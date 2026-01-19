import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { 
  LayoutDashboard, Users, CalendarDays, DollarSign, Settings, 
  LogOut, Menu, X, Globe, Shield, Trophy, GraduationCap,
  Building2, UserCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const Sidebar = ({ isOpen, closeSidebar }) => {
  const { logout, user } = useAuth();
  const { t, toggleLanguage, language } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    {
      title: t('dashboard'),
      icon: LayoutDashboard,
      path: '/dashboard',
    },
    {
      title: t('clubs'),
      icon: Building2,
      subItems: [
        { title: t('clubsList'), path: '/clubs' },
        { title: t('teams'), path: '/teams' },
      ]
    },
    {
      title: t('players'),
      icon: Users,
      subItems: [
        { title: t('playersList'), path: '/players' },
        { title: t('transfers'), path: '/transfers' },
        { title: t('contracts'), path: '/contracts' },
      ]
    },
    {
      title: t('school'),
      icon: GraduationCap,
      subItems: [
        { title: t('dashboard'), path: '/school/dashboard' },
        { title: t('programs'), path: '/school/programs' },
        { title: t('registrations'), path: '/school/registrations' },
        { title: t('payments'), path: '/school/payments' },
        { title: t('reports'), path: '/school/reports' },
      ]
    },
    {
      title: t('matches'),
      icon: Trophy,
      subItems: [
        { title: t('dashboard'), path: '/matches/dashboard' },
        { title: t('calendar'), path: '/matches/calendar' },
        { title: t('matchesList'), path: '/matches' },
        { title: t('competitions'), path: '/matches/competitions' },
        { title: t('statistics'), path: '/matches/statistics' },
        { title: t('createMatch'), path: '/matches/create' },
      ]
    },
  ];

  if (user?.role === 'super_admin') {
    menuItems.push({
      title: t('settings'),
      icon: Settings,
      subItems: [
        { title: t('academySettings'), path: '/settings/academy' },
        { title: t('fieldsLocations'), path: '/settings/fields' },
        { title: t('seasons'), path: '/settings/seasons' },
        { title: t('pricingFees'), path: '/settings/pricing' },
        { title: t('paymentMethods'), path: '/settings/payment-methods' },
        { title: t('usersManagement'), path: '/settings/users' },
      ]
    });
  }

  const [expandedItems, setExpandedItems] = useState([]);

  const toggleExpand = (index) => {
    setExpandedItems(prev => 
      prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
    );
  };

  const isActive = (path) => location.pathname === path;

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden" 
          onClick={closeSidebar}
          data-testid="sidebar-overlay"
        />
      )}
      
      {/* Sidebar */}
      <aside 
        className={`
          fixed lg:sticky top-0 h-screen bg-white border-e z-50
          transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : language === 'ar' ? 'translate-x-full lg:translate-x-0' : '-translate-x-full lg:translate-x-0'}
          w-64 flex flex-col
        `}
        data-testid="sidebar"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <Shield className="h-8 w-8 text-primary" />
            <div>
              <h1 className="font-bold text-lg text-primary">TOUZANI</h1>
              <p className="text-xs text-muted-foreground">Elite Academy</p>
            </div>
          </div>
          <button 
            onClick={closeSidebar}
            className="lg:hidden"
            data-testid="sidebar-close-btn"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User Info */}
        <div className="p-4 border-b bg-muted/30">
          <div className="flex items-center gap-3">
            <UserCircle className="h-10 w-10 text-primary" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.full_name}</p>
              <p className="text-xs text-muted-foreground capitalize">{user?.role?.replace('_', ' ')}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {menuItems.map((item, index) => (
            <div key={index}>
              {item.subItems ? (
                <div>
                  <button
                    onClick={() => toggleExpand(index)}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-md hover:bg-muted/50 transition-colors"
                    data-testid={`menu-item-${item.title}`}
                  >
                    <item.icon className="h-5 w-5 text-muted-foreground" />
                    <span className="flex-1 text-start text-sm font-medium">{item.title}</span>
                    <span className={`text-muted-foreground transition-transform ${expandedItems.includes(index) ? 'rotate-90' : ''}`}>
                      {language === 'ar' ? '‹' : '›'}
                    </span>
                  </button>
                  {expandedItems.includes(index) && (
                    <div className="mt-1 space-y-1 ms-6">
                      {item.subItems.map((subItem, subIndex) => (
                        <button
                          key={subIndex}
                          onClick={() => {
                            navigate(subItem.path);
                            closeSidebar();
                          }}
                          className={`
                            w-full text-start px-3 py-2 rounded-md text-sm transition-colors
                            ${isActive(subItem.path) 
                              ? 'bg-primary text-primary-foreground font-medium' 
                              : 'hover:bg-muted/50 text-muted-foreground'
                            }
                          `}
                          data-testid={`submenu-item-${subItem.title}`}
                        >
                          {subItem.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => {
                    navigate(item.path);
                    closeSidebar();
                  }}
                  className={`
                    w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors
                    ${isActive(item.path) 
                      ? 'bg-primary text-primary-foreground' 
                      : 'hover:bg-muted/50 text-muted-foreground'
                    }
                  `}
                  data-testid={`menu-item-${item.title}`}
                >
                  <item.icon className="h-5 w-5" />
                  <span className="text-sm font-medium">{item.title}</span>
                </button>
              )}
            </div>
          ))}
        </nav>

        {/* Footer Actions */}
        <div className="p-3 border-t space-y-2">
          <Button
            variant="outline"
            size="sm"
            onClick={toggleLanguage}
            className="w-full justify-start"
            data-testid="language-toggle-btn"
          >
            <Globe className="h-4 w-4 me-2" />
            {language === 'fr' ? 'العربية' : 'Français'}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={logout}
            className="w-full justify-start"
            data-testid="logout-btn"
          >
            <LogOut className="h-4 w-4 me-2" />
            {t('logout')}
          </Button>
        </div>
      </aside>
    </>
  );
};

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAuth();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar 
        isOpen={sidebarOpen} 
        closeSidebar={() => setSidebarOpen(false)} 
      />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="h-16 border-b bg-white flex items-center px-4 lg:px-6">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden me-4"
            data-testid="sidebar-open-btn"
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex-1">
            <h2 className="text-lg font-semibold">{user?.full_name}</h2>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
