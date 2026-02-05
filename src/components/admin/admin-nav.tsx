
'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookCopy, Users, ShieldQuestion, Award } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function AdminNav() {
    const pathname = usePathname();
    const navItems = [
        { href: '/admin/users', label: 'Users', icon: Users },
        { href: '/admin/syllabus', label: 'Syllabus', icon: BookCopy },
        { href: '/admin/requests', label: 'Unban Requests', icon: ShieldQuestion },
        { href: '/admin/premium', label: 'Premium', icon: Award },
    ];
    return (
        <nav className="grid items-start gap-1">
            {navItems.map(item => (
                <Button
                    key={item.href}
                    asChild
                    variant={pathname.startsWith(item.href) ? 'secondary' : 'ghost'}
                    className="w-full justify-start"
                >
                    <Link href={item.href}>
                        <item.icon className="mr-3 h-4 w-4" />
                        {item.label}
                    </Link>
                </Button>
            ))}
        </nav>
    );
}
