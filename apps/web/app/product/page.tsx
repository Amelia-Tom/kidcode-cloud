import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays, ChevronLeft, ClipboardCheck, Users } from 'lucide-react';
import { AppearanceControl } from '../appearance';
import { ModuleSymbol } from '../ios-symbols';

export const metadata: Metadata = {
  title: '童码云｜少儿编程机构教务 SaaS',
  description: '在童码云统一管理招生、排课、课时、教学和家校协作。',
};

const features = [
  {
    title: '招生与学员管理',
    text: '跟进意向学员和试听进度，统一查看班级与课时。',
    icon: Users,
  },
  {
    title: '教学与教务协同',
    text: '集中排课，检查老师与教室冲突。到课结算同步更新课时余额。',
    icon: CalendarDays,
  },
  {
    title: '家校信息同步',
    text: '家长查看孩子课表和老师反馈，并提交请假申请。',
    icon: ClipboardCheck,
  },
];

export default function Product() {
  return (
    <div className="ios-product">
      <header className="ios-product-bar">
        <Link href="/" aria-label="返回工作台" className="ios-product-back">
          <ChevronLeft size={25} aria-hidden="true" />
        </Link>
        <strong>童码云</strong>
        <AppearanceControl />
      </header>
      <main>
        <ModuleSymbol name="codex" size={54} />
        <h1>把每一堂课，教得更好。</h1>
        <p className="ios-product-intro">
          在童码云管理少儿编程机构的招生、排课、教学与家校反馈。
        </p>
        <ul className="ios-product-features" aria-label="童码云功能">
          {features.map(({ title, text, icon: Icon }) => (
            <li key={title}>
              <span className="ios-product-feature-icon"><Icon size={23} aria-hidden="true" /></span>
              <div><strong>{title}</strong><p>{text}</p></div>
            </li>
          ))}
        </ul>
        <div className="ios-product-action">
          <Link href="/">进入演示工作台</Link>
        </div>
      </main>
    </div>
  );
}
