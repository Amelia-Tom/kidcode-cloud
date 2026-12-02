import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CalendarDays, ClipboardCheck, Users } from 'lucide-react';
import { Brand } from '../brand';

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
    <div className="landing">
      <header>
        <Brand />
        <Link className="button primary" href="/">
          进入演示工作台 <ArrowRight size={16} />
        </Link>
      </header>
      <main>
        <section className="hero">
          <div>
            <h1>把每一堂课，教得更好。</h1>
            <p>
              童码云为少儿编程机构提供从招生、排课到教学与家校反馈的一体化工作台。
            </p>
          </div>
        </section>
        <section className="landing-features" aria-label="童码云功能">
          {features.map((item) => (
            <div className="portal-card" key={item.title}>
              <item.icon size={25} />
              <div>
                <strong>{item.title}</strong>
                <p>{item.text}</p>
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
