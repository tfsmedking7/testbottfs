import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useLanguage } from '@/contexts/LanguageContext';
import { Users, Shield, Trophy, DollarSign, AlertCircle, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const StatCard = ({ title, value, icon: Icon, description, trend }) => (
  <Card className="hover:border-green-500/50 transition-colors" data-testid="stat-card">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium text-muted-foreground">
        {title}
      </CardTitle>
      <Icon className="h-5 w-5 text-primary" />
    </CardHeader>
    <CardContent>
      <div className="text-3xl font-bold">{value}</div>
      {description && (
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      )}
      {trend && (
        <div className="flex items-center gap-1 mt-2 text-xs text-green-600">
          <TrendingUp className="h-3 w-3" />
          {trend}
        </div>
      )}
    </CardContent>
  </Card>
);

export default function DashboardPage() {
  const { t } = useLanguage();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const response = await axios.get(`${API_URL}/dashboard/stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64" data-testid="loading-spinner">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500" data-testid="dashboard-page">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-black uppercase tracking-tight text-foreground">
          {t('dashboard')}
        </h1>
        <p className="text-muted-foreground mt-2">
          {t('welcomeBack')}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t('totalPlayers')}
          value={stats?.total_players || 0}
          icon={Users}
          description={t('active')}
        />
        <StatCard
          title={t('totalTeams')}
          value={stats?.total_teams || 0}
          icon={Shield}
          description="Toutes catégories"
        />
        <StatCard
          title={t('upcomingMatches')}
          value={stats?.total_matches_upcoming || 0}
          icon={Trophy}
          description="Ce mois"
        />
        <StatCard
          title={t('paymentsThisMonth')}
          value={`${(stats?.total_payments_this_month || 0).toFixed(2)} MAD`}
          icon={DollarSign}
          description="Total"
        />
      </div>

      {/* Unpaid Alert */}
      {stats?.unpaid_count > 0 && (
        <Card className="border-orange-500/50 bg-orange-50 dark:bg-orange-950/20" data-testid="unpaid-alert">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-700 dark:text-orange-500">
              <AlertCircle className="h-5 w-5" />
              {t('unpaidPlayers')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              <strong>{stats.unpaid_count}</strong> joueur(s) n'ont pas encore payé ce mois.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Recent Activity */}
      <Card data-testid="recent-activity-card">
        <CardHeader>
          <CardTitle>{t('recentActivity')}</CardTitle>
          <CardDescription>Dernières actions dans le système</CardDescription>
        </CardHeader>
        <CardContent>
          {stats?.recent_activities && stats.recent_activities.length > 0 ? (
            <div className="space-y-3">
              {stats.recent_activities.map((activity, index) => (
                <div 
                  key={index} 
                  className="flex items-start gap-3 p-3 rounded-md bg-muted/50 hover:bg-muted transition-colors"
                  data-testid="activity-item"
                >
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <div className="h-2 w-2 rounded-full bg-primary"></div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">
                      {activity.user_name} - <span className="text-muted-foreground">{activity.action}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {activity.entity_type} • {new Date(activity.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">
              {t('noData')}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
