import { ReactNode } from 'react';
import Sidebar from './Sidebar';

type Props = {
  children: ReactNode;
  activePage: string;
  onPageChange: (page: string) => void;
};

export default function Layout({ children, activePage, onPageChange }: Props) {
  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar activePage={activePage} onPageChange={onPageChange} />
      <div className="flex-1 overflow-auto">
        {children}
      </div>
    </div>
  );
}
