import { RenderModalOptions } from '@backend/common/slack/renderModal';
import { BlockBuilder, stateValues } from '@backend/slack/blocks';

export abstract class BaseSlackController<
  BlockIdType extends Record<string, any> = Record<string, any>,
> {
  modal(options: Omit<RenderModalOptions, 'blocks'>) {
    return new BlockBuilder<Extract<keyof BlockIdType, string>>().modal(
      options,
    );
  }

  stateValues(state: Record<string, any>) {
    return stateValues<BlockIdType>(state);
  }
}
