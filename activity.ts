import type { Activity } from './observer';
import type { Mode } from './mascot';

const delivery: Record<string, string> = {
  queued: '等待投递',
  adapter_received: '适配器已收到',
  host_accepted: '会话已接收',
  rejected: '投递被拒绝',
  delivery_unknown: '送达状态未知',
  expired: '投递过期',
};
export function describe(e: Activity): { label: string; icon: string; mode: Mode } {
  switch (e.type) {
    case 'tool.executed':
      return {
        label: `${e.tool || '工具'} ${e.ok === false ? '执行失败' : '执行结束'}`,
        icon: '>_',
        mode: e.ok === false ? 'error' : 'tool',
      };
    case 'model.request':
      return {
        label: e.ok === false ? '模型请求失败' : '模型已响应',
        icon: '✦',
        mode: e.ok === false ? 'error' : 'model',
      };
    case 'run.started':
      return { label: '开始执行', icon: '▷', mode: 'active' };
    case 'run.finished':
      if (e.status === 'aborted') return { label: '执行中止', icon: 'Ⅱ', mode: 'error' };
      return {
        label: e.status === 'ended' ? '执行结束' : `执行结束 · ${e.status ?? '未知状态'}`,
        icon: '✓',
        mode: e.status === 'ended' ? 'done' : 'error',
      };
    case 'foldport.summary_applied':
      return { label: '已应用上下文摘要', icon: '≋', mode: 'fold' };
    case 'agent.delegated':
      return {
        label: `委派子任务${e.children != null ? ` × ${e.children}` : ''}`,
        icon: '⑂',
        mode: 'message',
      };
    case 'intercom.message':
      return { label: '发出消息', icon: '↗', mode: 'message' };
    case 'intercom.delivery':
      return { label: delivery[e.status ?? ''] ?? '消息投递', icon: '↘', mode: 'message' };
    default:
      return { label: e.type, icon: '·', mode: 'online' };
  }
}

export function confirmedDeliveries(events: Activity[]) {
  const authors = new Map<string, string>();
  const senders = new Map<number, string>();
  for (const e of events) {
    if (!e.message) continue;
    if (e.type === 'intercom.message') authors.set(e.message, e.agent);
    if (e.type === 'intercom.delivery' && e.status === 'host_accepted') {
      const sender = authors.get(e.message);
      if (sender) senders.set(e.seq, sender);
    }
  }
  return senders;
}
