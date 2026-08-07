import QuillAutoLinks from '@web/common/QuillAutoLinks';
import Quill from 'quill';

export function initQuill() {
  Quill.register('modules/autoLinks', QuillAutoLinks);
}
