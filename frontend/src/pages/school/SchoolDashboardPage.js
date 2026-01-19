import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Users, UserCheck, FileText, DollarSign, TrendingUp, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

export default function SchoolDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [playersRes, inscriptionsRes, paymentsRes, programsRes] = await Promise.all([
        axios.get(`${API_URL}/players`),
        axios.get(`${API_URL}/inscriptions`),
        axios.get(`${API_URL}/payments`),
        axios.get(`${API_URL}/programs`)
      ]);

      const activePlayers = playersRes.data.filter(p => p.status === 'active').length;
      const pendingInscriptions = inscriptionsRes.data.filter(i => i.status === 'pending').length;
      const currentMonth = new Date().toISOString().slice(0, 7);
      const monthlyPayments = paymentsRes.data.filter(p => p.month === currentMonth);
      const totalIncome = monthlyPayments.reduce((sum, p) => sum + p.amount, 0);

      setStats({
        totalPlayers: playersRes.data.length,
        activePlayers,
        pendingInscriptions,
        totalPrograms: programsRes.data.length,
        monthlyIncome: totalIncome,
        paidPlayers: monthlyPayments.length,
        unpaidPlayers: activePlayers - monthlyPayments.length
      });
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;

  return (
    <div className="space-y-6" data-testid="school-dashboard">
      <div>
        <h1 className="text-4xl font-black uppercase">École - Tableau de Bord</h1>
        <p className="text-muted-foreground mt-2">Vue d'ensemble des activités de l'académie</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Joueurs</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalPlayers || 0}</div>
            <p className="text-xs text-muted-foreground">{stats?.activePlayers || 0} actifs</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inscriptions</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats?.pendingInscriptions || 0}</div>
            <p className="text-xs text-muted-foreground">En attente</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Programmes</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalPrograms || 0}</div>
            <p className="text-xs text-muted-foreground">Programmes actifs</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revenus ce Mois</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{(stats?.monthlyIncome || 0).toFixed(2)} MAD</div>
            <p className="text-xs text-muted-foreground">{stats?.paidPlayers || 0} paiements</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5" />Paiements</CardTitle>
            <CardDescription>Statut des paiements ce mois</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Joueurs payés</span>
                  <span className="text-sm text-muted-foreground">{stats?.paidPlayers}/{stats?.activePlayers}</span>
                </div>
                <Progress value={(stats?.paidPlayers / stats?.activePlayers) * 100 || 0} className="h-2" />
              </div>
              <div className="grid grid-cols-2 gap-4 pt-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Payés</p>
                  <p className="text-2xl font-bold text-green-600">{stats?.paidPlayers || 0}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Impayés</p>
                  <p className="text-2xl font-bold text-red-600">{stats?.unpaidPlayers || 0}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-800"><AlertCircle className="h-5 w-5" />Actions Requises</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats?.pendingInscriptions > 0 && (
                <div className="flex items-center justify-between p-3 bg-white rounded-md">
                  <span className="text-sm font-medium">{stats.pendingInscriptions} inscription(s) en attente</span>
                  <span className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded">À traiter</span>
                </div>
              )}
              {stats?.unpaidPlayers > 0 && (
                <div className="flex items-center justify-between p-3 bg-white rounded-md">
                  <span className="text-sm font-medium">{stats.unpaidPlayers} joueur(s) impayé(s)</span>
                  <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">Urgent</span>
                </div>
              )}
              {stats?.pendingInscriptions === 0 && stats?.unpaidPlayers === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">Tout est à jour !</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
