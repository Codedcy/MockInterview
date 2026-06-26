import { ApiError } from './api';

const CLIENT_ERRORS: Record<string, string> = {
  UPLOAD_NO_FILE: '请先选择一个文件再上传',
  UPLOAD_UNSUPPORTED_TYPE: '该文件格式暂不支持，请上传 PDF 或 DOCX 格式的简历',
  UPLOAD_FILE_TOO_LARGE: '文件大小超过 10MB 限制',
  MICROPHONE_DENIED: '需要麦克风权限才能使用语音输入，请在浏览器设置中允许',
  BROWSER_NO_SPEECH: '当前浏览器不支持语音输入，请使用 Chrome 或 Edge',
  SERVICE_UNREACHABLE: '无法连接服务，请确认服务已启动',
};

export function getUserMessage(error: unknown): string {
  if (error instanceof ApiError) return error.userMessage;
  if (error instanceof Error && CLIENT_ERRORS[error.message]) return CLIENT_ERRORS[error.message];
  if (error instanceof Error) return error.message;
  return '操作失败，请稍后重试';
}
