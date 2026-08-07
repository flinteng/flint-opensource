import clc from 'cli-color';
import { chunk, flatten, upperFirst } from 'lodash';
import { fork } from 'node:child_process';
import path from 'path';
import {
  ClassDeclaration,
  Decorator,
  FunctionDeclarationStructure,
  MethodDeclaration,
  ParameterDeclaration,
  ParameterDeclarationStructure,
  Project,
  StructureKind,
  SyntaxKind,
  TypeFormatFlags,
} from 'ts-morph';

async function main() {
  if (process.argv[2] === 'child') {
    const files = process.argv.slice(3);

    const project = new Project({
      tsConfigFilePath: 'tsconfig.json',
      skipAddingFilesFromTsConfig: true,
    });
    project.addSourceFilesAtPaths(files);
    project.resolveSourceFileDependencies();

    const controllers = project
      .getSourceFiles('backend/**/*.controller.ts')
      .flatMap((sf) => sf.getClasses())
      .filter((cd) =>
        cd
          .getDecorators()
          .map((d) => d.getFullName())
          .includes('Controller'),
      );

    const controllerWork = [];
    for (const controller of controllers) {
      controllerWork.push(processController(project, controller));
    }
    await Promise.all(controllerWork);
  } else {
    const project = new Project({
      tsConfigFilePath: 'tsconfig.json',
      skipAddingFilesFromTsConfig: true,
    });
    project.addSourceFilesAtPaths('backend/**/*.controller.ts');

    const files = project
      .getSourceFiles('backend/**/*.controller.ts')
      .map((sf) => sf.getFilePath());

    const promises = [];
    for (const fileChunk of chunk(files, files.length / 2)) {
      const child = fork(__filename, ['child', ...fileChunk], {
        execArgv: ['-r', 'ts-node/register'],
      });
      promises.push(
        new Promise((resolve) => {
          child.on('close', resolve);
        }),
      );
    }
    await Promise.all(promises);
  }
}

async function runSync() {
  const project = new Project({
    tsConfigFilePath: 'tsconfig.json',
    skipAddingFilesFromTsConfig: true,
  });
  project.addSourceFilesAtPaths('backend/**/*.controller.ts');
  project.resolveSourceFileDependencies();

  const controllers = project
    .getSourceFiles('backend/**/*.controller.ts')
    .flatMap((sf) => sf.getClasses())
    .filter((cd) =>
      cd
        .getDecorators()
        .map((d) => d.getFullName())
        .includes('Controller'),
    );

  for (const controller of controllers) {
    await processController(project, controller);
  }
}

const httpDecorators = new Set<string>([
  'Get',
  'Post',
  'Put',
  'Patch',
  'Delete',
]);
async function processController(
  project: Project,
  controller: ClassDeclaration,
) {
  const httpMethods = controller
    .getMethods()
    .filter((md) =>
      md.getDecorators().some((d) => httpDecorators.has(d.getFullName())),
    );

  const methodWork: Promise<FunctionDeclarationStructure[]>[] = [];
  for (const method of httpMethods) {
    methodWork.push(processMethod(controller, method));
  }

  const functions = flatten(await Promise.all(methodWork));

  if (functions.length === 0) {
    console.log(
      `No client methods generated for ${controller
        .getSourceFile()
        .getFilePath()}`,
    );
    return;
  }

  const generatedName = controller.getName().replace(/Controller$/, 'Client');
  const sourceFile = project.createSourceFile(
    `client/${generatedName}.ts`,
    {
      statements: [
        ...controller
          .getSourceFile()
          .getImportDeclarations()
          .filter(
            (id) =>
              !id.isModuleSpecifierRelative() &&
              !id.getModuleSpecifierValue().startsWith('@nestjs') &&
              !id.getModuleSpecifierValue().startsWith('@backend'),
          )
          .map((id) => id.getStructure()),
        `import { useApi } from '@web/common/useApi';`,
        `import { get, post, put, patch, del } from '@web/common/api';`,
        `import { stringifyUrl } from 'query-string/base';`,
      ],
    },
    { overwrite: true },
  );

  sourceFile.addFunctions(functions);
  sourceFile.formatText({ indentSize: 2 });
  sourceFile.fixUnusedIdentifiers();
  sourceFile.save();
  controller.forget();
  sourceFile.forget();
}

async function processMethod(
  controller: ClassDeclaration,
  method: MethodDeclaration,
): Promise<FunctionDeclarationStructure[]> {
  if (method.getDecorator('Get')) {
    return await processGetMethod(controller, method);
  } else if (method.getDecorator('Post')) {
    return await processPostMethod(controller, method);
  } else if (method.getDecorator('Delete')) {
    return await processDeleteMethod(controller, method);
  } else if (method.getDecorator('Put')) {
    return await processPutMethod(controller, method);
  } else if (method.getDecorator('Patch')) {
    return await processPatchMethod(controller, method);
  }

  return [];
}

const shouldGenerateClient = (method: MethodDeclaration): boolean => {
  const parameters = method.getParameters();
  if (method.getDecorator('NoClientGeneration')) {
    return false;
  }

  for (const parameter of parameters) {
    const isRawRequest =
      parameter.getDecorator('Req') || parameter.getDecorator('Request');
    if (isRawRequest) {
      return false;
    }
  }

  return true;
};

async function processPostMethod(
  controller: ClassDeclaration,
  method: MethodDeclaration,
): Promise<FunctionDeclarationStructure[]> {
  const controllerMethodName = `${controller.getName()}.${method.getName()}`;
  const controllerRoute = extractControllerRoute(controller);
  const routeDecorator = method.getDecorator('Post');
  const rawMethodRoute = extractRoute(routeDecorator);
  const parameters = method.getParameters();

  if (!shouldGenerateClient(method)) {
    console.log(`Skipping generation for ${controllerMethodName}`);
    return [];
  }

  console.log(clc.green(`Processing POST ${controllerMethodName}`));
  const clientParameters = getClientParameters(parameters);

  const paramInfoList = extractParamInfo(parameters);

  const route = createClientRoute(
    controllerRoute,
    rawMethodRoute,
    paramInfoList,
  );

  const responseType = method.getReturnTypeNode()
    ? generateClientReturnType(method)
    : null;
  const bodyDto = extractBodyDto(parameters);
  if (bodyDto) {
    const func: FunctionDeclarationStructure = {
      kind: StructureKind.Function,
      name: computeMethodName(method.getName()),
      parameters: clientParameters,
      isExported: true,
      statements: responseType
        ? `return post<${bodyDto.type}, ${responseType}>(\`${route}\`, ${bodyDto.variableName})`
        : `return post<${bodyDto.type}>(\`${route}\`, ${bodyDto.variableName})`,
    };
    return [func];
  }

  // Separate body part case (ex: `@Body('arg1')`)
  const bodyParts = extractDtoBodyParts(parameters);
  const bodyTypeStatement = bodyParts
    .map((part) => {
      return `${part.bodyName}: ${part.type}`;
    })
    .join(';\n');
  const bodyParameterStatements = bodyParts
    .map(({ bodyName, variableName }) => {
      return `${bodyName}: ${variableName}`;
    })
    .join(',\n');

  const bodyStatement =
    bodyParts.length > 0 ? `, {${bodyParameterStatements}}` : '';
  const func: FunctionDeclarationStructure = {
    kind: StructureKind.Function,
    name: computeMethodName(method.getName()),
    parameters: clientParameters,
    isExported: true,
    statements: responseType
      ? `return post<{${bodyTypeStatement}}, ${responseType}>(\`${route}\`${bodyStatement})`
      : `return post<{${bodyTypeStatement}}>(\`${route}\`${bodyStatement})`,
  };
  return [func];
}

async function processPutMethod(
  controller: ClassDeclaration,
  method: MethodDeclaration,
): Promise<FunctionDeclarationStructure[]> {
  const controllerMethodName = `${controller.getName()}.${method.getName()}`;
  const controllerRoute = extractControllerRoute(controller);
  const routeDecorator = method.getDecorator('Put');
  const rawMethodRoute = extractRoute(routeDecorator);
  const parameters = method.getParameters();

  if (!shouldGenerateClient(method)) {
    console.log(`Skipping generation for ${controllerMethodName}`);
    return [];
  }

  console.log(clc.green(`Processing PUT ${controllerMethodName}`));
  const clientParameters = getClientParameters(parameters);

  const paramInfoList = extractParamInfo(parameters);

  const route = createClientRoute(
    controllerRoute,
    rawMethodRoute,
    paramInfoList,
  );

  const responseType = method.getReturnTypeNode()
    ? generateClientReturnType(method)
    : null;
  const bodyDto = extractBodyDto(parameters);
  if (bodyDto) {
    const func: FunctionDeclarationStructure = {
      kind: StructureKind.Function,
      name: computeMethodName(method.getName()),
      parameters: clientParameters,
      isExported: true,
      statements: responseType
        ? `return put<${bodyDto.type}, ${responseType}>(\`${route}\`, ${bodyDto.variableName})`
        : `return put<${bodyDto.type}>(\`${route}\`, ${bodyDto.variableName})`,
    };
    return [func];
  }

  // Separate body part case (ex: `@Body('arg1')`)
  const bodyParts = extractDtoBodyParts(parameters);
  const bodyTypeStatement = bodyParts
    .map((part) => {
      return `${part.bodyName}: ${part.type}`;
    })
    .join(';\n');
  const bodyParameterStatements = bodyParts
    .map(({ bodyName, variableName }) => {
      return `${bodyName}: ${variableName}`;
    })
    .join(',\n');

  const bodyStatement =
    bodyParts.length > 0 ? `, {${bodyParameterStatements}}` : '';
  const func: FunctionDeclarationStructure = {
    kind: StructureKind.Function,
    name: computeMethodName(method.getName()),
    parameters: clientParameters,
    isExported: true,
    statements: responseType
      ? `return put<{${bodyTypeStatement}}, ${responseType}>(\`${route}\`${bodyStatement})`
      : `return put<{${bodyTypeStatement}}>(\`${route}\`${bodyStatement})`,
  };
  return [func];
}

async function processGetMethod(
  controller: ClassDeclaration,
  method: MethodDeclaration,
): Promise<FunctionDeclarationStructure[]> {
  const controllerMethodName = `${controller.getName()}.${method.getName()}`;
  const controllerRoute = extractControllerRoute(controller);
  const serverRouteDecorator = method.getDecorator('Get');
  const rawMethodRoute = extractRoute(serverRouteDecorator);

  if (!method.getReturnTypeNode()) {
    console.log(
      clc.red(`Skipping GET ${controllerMethodName}. No explicit return type`),
    );
    return [];
  }

  const parameters = method.getParameters();
  if (!shouldGenerateClient(method)) {
    console.log(`Skipping generation for ${controllerMethodName}`);
    return [];
  }

  console.log(clc.green(`Processing GET ${controllerMethodName}`));

  // The parameters we use for the generated method.
  const clientParameters = getClientParameters(parameters);

  const paramInfoList = extractParamInfo(parameters);

  const queryParamInfoList = parameters
    .filter((p) => !!p.getDecorator('Query'))
    .map((p) => {
      const queryName = p
        .getDecorator('Query')
        .getArguments()[0]
        .asKindOrThrow(SyntaxKind.StringLiteral)
        .getLiteralValue();
      return {
        queryName,
        variableName: p.getName(),
        isOptional: p.isOptional(),
        type: p.getType(),
      };
    });

  const route = createClientRoute(
    controllerRoute,
    rawMethodRoute,
    paramInfoList,
  );
  const responseType = generateClientReturnType(method);

  const queryObj = queryParamInfoList
    .map(({ queryName, variableName }) => `${queryName}: ${variableName}`)
    .join(',\n');
  const statements = `const url = stringifyUrl({
    url: \`${route}\`,
    query: {
      ${queryObj}
    }
  });
  `;

  const functions: FunctionDeclarationStructure[] = [];
  functions.push({
    kind: StructureKind.Function,
    name: `use${upperFirst(method.getName())}`,
    parameters: clientParameters,
    isExported: true,
    statements: `${statements}\nreturn useApi<${responseType}>(url)`,
  });
  functions.push({
    kind: StructureKind.Function,
    name: computeMethodName(method.getName()),
    parameters: clientParameters,
    isExported: true,
    statements: `${statements}\nreturn get<${responseType}>(url)`,
  });

  method.forget();
  return functions;
}

async function processDeleteMethod(
  controller: ClassDeclaration,
  method: MethodDeclaration,
): Promise<FunctionDeclarationStructure[]> {
  const controllerMethodName = `${controller.getName()}.${method.getName()}`;
  const controllerRoute = extractControllerRoute(controller);
  const serverRouteDecorator = method.getDecorator('Delete');
  const rawMethodRoute = extractRoute(serverRouteDecorator);

  const parameters = method.getParameters();
  if (!shouldGenerateClient(method)) {
    console.log(`Skipping generation for ${controllerMethodName}`);
    return [];
  }

  console.log(clc.green(`Processing DELETE ${controllerMethodName}`));

  // The parameters we use for the generated method.
  const clientParameters = getClientParameters(parameters);

  const paramInfoList = extractParamInfo(parameters);

  const route = createClientRoute(
    controllerRoute,
    rawMethodRoute,
    paramInfoList,
  );

  const func: FunctionDeclarationStructure = {
    kind: StructureKind.Function,
    name: computeMethodName(method.getName()),
    parameters: clientParameters,
    isExported: true,
    statements: `\nreturn del(\`${route}\`)`,
  };

  method.forget();

  return [func];
}

async function processPatchMethod(
  controller: ClassDeclaration,
  method: MethodDeclaration,
): Promise<FunctionDeclarationStructure[]> {
  const controllerMethodName = `${controller.getName()}.${method.getName()}`;
  const controllerRoute = extractControllerRoute(controller);
  const routeDecorator = method.getDecorator('Patch');
  const rawMethodRoute = extractRoute(routeDecorator);
  const parameters = method.getParameters();

  if (!shouldGenerateClient(method)) {
    console.log(`Skipping generation PATCH ${controllerMethodName}`);
    return [];
  }

  console.log(clc.green(`Processing PATCH ${controllerMethodName}`));
  const clientParameters = getClientParameters(parameters);

  const paramInfoList = extractParamInfo(parameters);

  const route = createClientRoute(
    controllerRoute,
    rawMethodRoute,
    paramInfoList,
  );

  const responseType = method.getReturnTypeNode()
    ? generateClientReturnType(method)
    : null;
  const bodyDto = extractBodyDto(parameters);
  if (bodyDto) {
    const func: FunctionDeclarationStructure = {
      kind: StructureKind.Function,
      name: computeMethodName(method.getName()),
      parameters: clientParameters,
      isExported: true,
      statements: responseType
        ? `return patch<${bodyDto.type}, ${responseType}>(\`${route}\`, ${bodyDto.variableName})`
        : `return patch<${bodyDto.type}>(\`${route}\`, ${bodyDto.variableName})`,
    };
    return [func];
  }

  // Separate body part case (ex: `@Body('arg1')`)
  const bodyParts = extractDtoBodyParts(parameters);
  const bodyTypeStatement = bodyParts
    .map((part) => {
      return `${part.bodyName}: ${part.type}`;
    })
    .join(';\n');
  const bodyParameterStatements = bodyParts
    .map(({ bodyName, variableName }) => {
      return `${bodyName}: ${variableName}`;
    })
    .join(',\n');

  const bodyStatement =
    bodyParts.length > 0 ? `, {${bodyParameterStatements}}` : '';
  const func: FunctionDeclarationStructure = {
    kind: StructureKind.Function,
    name: computeMethodName(method.getName()),
    parameters: clientParameters,
    isExported: true,
    statements: responseType
      ? `return patch<{${bodyTypeStatement}}, ${responseType}>(\`${route}\`${bodyStatement})`
      : `return patch<{${bodyTypeStatement}}>(\`${route}\`${bodyStatement})`,
  };
  return [func];
}

// Converts the server method's return type to the type the client sees.
// Promise<XResponse> -> XResponse
// XResponse -> XResponse
const generateClientReturnType = (method: MethodDeclaration): string => {
  const returnType = method.getReturnType();
  return returnType.getTargetType() &&
    returnType.getTargetType().getText().startsWith('Promise<')
    ? method
        .getReturnType()
        .getTypeArguments()[0]
        .getText(method, TypeFormatFlags.UseAliasDefinedOutsideCurrentScope)
    : method
        .getReturnType()
        .getText(method, TypeFormatFlags.UseAliasDefinedOutsideCurrentScope);
};

const createClientRoute = (
  controllerRoute: string,
  rawMethodRoute: string,
  paramInfoList: ParamInfo[],
): string => {
  let route = path.join('/', controllerRoute, rawMethodRoute);
  for (const { routeParam, variableName } of paramInfoList) {
    route = route.replace(routeParam, `\${${variableName}}`);
  }

  return route;
};

const extractDtoBodyParts = (
  parameters: ParameterDeclaration[],
): BodyInfo[] | null => {
  const bodyParameters = parameters.filter((p) => !!p.getDecorator('Body'));
  // If there's a `@Body()` decorator with no arguments for a DTO,
  // but we're extracting individual parts like `@Body('fieldOne')`
  // we don't know what to generate now.
  if (
    bodyParameters.some(
      (p) => p.getDecorator('Body').getArguments().length === 0,
    )
  ) {
    return null;
  }

  return bodyParameters.map((param) => {
    return {
      variableName: param.getName(),
      bodyName: param
        .getDecorator('Body')
        .getArguments()[0]
        .asKindOrThrow(SyntaxKind.StringLiteral)
        .getLiteralValue(),
      type: param
        .getType()
        .getText(param, TypeFormatFlags.UseAliasDefinedOutsideCurrentScope),
    };
  });
};

const extractBodyDto = (
  parameters: ParameterDeclaration[],
): DtoBodyInfo | null => {
  const bodyParameters = parameters.filter((p) => !!p.getDecorator('Body'));
  if (bodyParameters.length !== 1) {
    return null;
  }
  const bodyParameter = bodyParameters[0];
  if (bodyParameter.getDecorator('Body').getArguments().length !== 0) {
    return null;
  }

  return {
    variableName: bodyParameter.getName(),
    type: bodyParameter
      .getType()
      .getText(
        bodyParameter,
        TypeFormatFlags.UseAliasDefinedOutsideCurrentScope,
      ),
  };
};

interface ParamInfo {
  routeParam: string;
  variableName: string;
}

// Names reserved by our code generation that will lead to collisions, and
// what the method should be named instead.
const RESERVED_NAMES = new Map([
  ['get', 'getter'],
  ['put', 'putter'],
  ['del', 'deleter'],
  ['post', 'poster'],
  ['new', 'clientNew'],
]);
const computeMethodName = (existing: string): string => {
  if (RESERVED_NAMES.has(existing)) {
    return RESERVED_NAMES.get(existing);
  }
  return existing;
};

const getClientParameters = (
  parameters: ParameterDeclaration[],
): ParameterDeclarationStructure[] => {
  return parameters
    .filter(
      (p) =>
        !p.getDecorator('CurrentUser') &&
        !p.getDecorator('CustomerUser') &&
        !p.getDecorator('ImpersonatorUser'),
    )
    .map(
      (p): ParameterDeclarationStructure => ({
        ...p.getStructure(),
        decorators: null,
      }),
    );
};

// Parses each parameter and returns
// 1) how the parameter is represented in the route (`/my/path/:token` -> :token)
// 2) The variable name of the parameter that has the @Param(...) decorator.
const extractParamInfo = (parameters: ParameterDeclaration[]): ParamInfo[] => {
  return parameters
    .filter((p) => !!p.getDecorator('Param'))
    .map((p) => {
      const paramName = p
        .getDecorator('Param')
        .getArguments()[0]
        .asKindOrThrow(SyntaxKind.StringLiteral)
        .getLiteralValue();

      return { routeParam: `:${paramName}`, variableName: p.getName() };
    });
};

const extractControllerRoute = (controller: ClassDeclaration): string => {
  const decorator = controller.getDecoratorOrThrow('Controller');
  return decorator.getArguments().length === 0
    ? ''
    : decorator
        .getArguments()[0]
        .asKindOrThrow(SyntaxKind.StringLiteral)
        .getLiteralValue();
};

const extractRoute = (decorator: Decorator) => {
  if (!httpDecorators.has(decorator.getName())) {
    throw new Error(`cannot extract route from ${decorator.getName()}`);
  }
  return decorator.getArguments().length === 0
    ? ''
    : decorator
        .getArguments()[0]
        .asKindOrThrow(SyntaxKind.StringLiteral)
        .getLiteralValue();
};

interface DtoBodyInfo {
  variableName: string;
  type: string;
}

interface BodyInfo {
  bodyName: string;
  variableName: string;
  type: string;
}

//runSync();
main();
