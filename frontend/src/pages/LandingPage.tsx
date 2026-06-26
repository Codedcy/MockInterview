import { Link } from 'react-router-dom';
import { Icon } from '../components/icons/Icons';

const CARDS = [
  { to: '/dashboard', icon: 'icon-dashboard', title: '首页概览', desc: '查看面试统计数据、历史记录和快捷操作入口' },
  { to: '/resumes', icon: 'icon-file', title: '简历管理', desc: '上传、预览和管理个人简历文件' },
  { to: '/create-interview', icon: 'icon-plus', title: '创建面试', desc: '选择简历，配置目标公司、等级、岗位等信息' },
  { to: '/interview', icon: 'icon-message', title: '面试进行中', desc: '与 AI 面试官实时对话，支持语音输入和流式问题' },
  { to: '/report', icon: 'icon-clipboard', title: '面试报告', desc: '查看 AI 综合评估、各维度得分、优缺点分析和提升建议' },
  { to: '/library', icon: 'icon-book', title: '面经库', desc: '系统自动整理的面试知识点和提升建议，支持手动编辑' },
];

export default function LandingPage() {
  return (
    <>
      <div className="text-center py-12 px-6">
        <h1 className="font-display text-3xl font-semibold tracking-[-0.015em] leading-tight text-fg mb-2">
          Mock<span className="text-accent">Interview</span>
        </h1>
        <p className="text-lg text-muted max-w-[55ch] mx-auto">
          AI 驱动的模拟面试平台 — 上传简历，配置目标，开始实战演练，获取专业评估报告
        </p>
      </div>
      <div className="grid grid-cols-3 gap-6 px-12 pb-12 max-w-[1100px] mx-auto">
        {CARDS.map(c => (
          <Link
            key={c.to}
            to={c.to}
            className="bg-bg border border-border rounded-lg p-8 flex flex-col gap-3 no-underline text-fg transition-all duration-220 hover:shadow-raised hover:-translate-y-0.5 hover:border-accent"
          >
            <div className="w-12 h-12 rounded-md flex items-center justify-center mb-2" style={{background:'rgba(0,113,227,0.1)',color:'var(--color-accent)'}}>
              <Icon name={c.icon} size={24} />
            </div>
            <h3 className="font-display text-lg font-semibold">{c.title}</h3>
            <p className="text-sm text-muted leading-relaxed">{c.desc}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
