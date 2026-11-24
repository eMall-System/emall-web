import { Card } from '@/components/ui/card';
import type { LucideIcon } from 'lucide-react';

interface SectionPlaceholderProps {
  title: string;
  icon: LucideIcon;
  message: string;
}

export default function SectionPlaceholder({ title, icon: Icon, message }: SectionPlaceholderProps) {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
      <Card className="bg-white rounded-lg border shadow-sm py-16 text-center">
        <Icon className="h-10 w-10 text-gray-300 mx-auto" />
        <p className="mt-3 text-gray-500">{message}</p>
      </Card>
    </div>
  );
}
