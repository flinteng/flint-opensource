// Adapted from https://github.com/bugsnag/bugsnag-js/blob/next/packages/plugin-express/src/request-info.js
export interface RequestInfo {
  url?: string;
  path?: string;
  httpMethod?: string;
  headers?: Record<string, string>;
  httpVersion?: string;
  params?: any;
  query?: any;
  clientIp?: any;
  referer?: any;
  connection?: any;
  user?: any;
  impersonating?: any;
}

export const extractRequestInfo = (req): RequestInfo => {
  const connection = req.connection;
  const address = connection?.address?.();
  const portNumber = address?.port;
  const port =
    !portNumber || portNumber === 80 || portNumber === 443
      ? ''
      : `:${portNumber}`;
  const protocol =
    typeof req.protocol !== 'undefined'
      ? req.protocol
      : req.connection.encrypted
      ? 'https'
      : 'http';
  const hostname = (req.hostname || req.host || req.headers.host || '').replace(
    /:\d+$/,
    '',
  );
  const url = `${protocol}://${hostname}${port}${req.url}`;
  const requestInfo: RequestInfo = {
    url,
    path: req.path || req.url,
    httpMethod: req.method,
    headers: req.headers,
    httpVersion: req.httpVersion,
  };

  requestInfo.params = extractObject(req, 'params');
  requestInfo.query = extractObject(req, 'query');

  requestInfo.clientIp =
    req.ip || (connection ? connection.remoteAddress : undefined);
  requestInfo.referer = req.headers.referer || req.headers.referrer;

  if (connection) {
    requestInfo.connection = {
      remoteAddress: connection.remoteAddress,
      remotePort: connection.remotePort,
      bytesRead: connection.bytesRead,
      bytesWritten: connection.bytesWritten,
      localPort: portNumber,
      localAddress: address ? address.address : undefined,
      IPVersion: address ? address.family : undefined,
    };
  }

  return requestInfo;
};

// Adapted from https://github.com/bugsnag/bugsnag-js/blob/next/packages/core/lib/extract-object.js
const extractObject = (host, key) => {
  if (
    host[key] &&
    typeof host[key] === 'object' &&
    Object.keys(host[key]).length > 0
  ) {
    return host[key];
  } else {
    return undefined;
  }
};
