import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useLanguage } from '@/contexts/LanguageContext';
import { Plus, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

export default function TeamsPage() {
  const { t } = useLanguage();
  const [teams, setTeams] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [coaches, setCoaches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', category: 'U10', club_id: '', coach_id: '', season: '2024-2025' });

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => {
    fetchTeams();
    fetchClubs();
    fetchCoaches();
  }, []);

  const fetchTeams = async () => {
    try {
      const response = await axios.get(`${API_URL}/teams`);
      setTeams(response.data);
    } catch (error) {
      toast.error('Erreur lors du chargement des équipes');
    } finally {
      setLoading(false);
    }
  };

  const fetchClubs = async () => {
    try {
      const response = await axios.get(`${API_URL}/clubs`);
      setClubs(response.data);
    } catch (error) {
      console.error('Failed to fetch clubs:', error);
    }
  };

  const fetchCoaches = async () => {
    try {
      const response = await axios.get(`${API_URL}/users?role=coach`);
      setCoaches(response.data);
    } catch (error) {
      console.error('Failed to fetch coaches:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/teams`, formData);
      toast.success('Équipe ajoutée avec succès');
      setDialogOpen(false);
      resetForm();
      fetchTeams();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Une erreur est survenue');
    }
  };

  const resetForm = () => {
    setFormData({ name: '', category: 'U10', club_id: '', coach_id: '', season: '2024-2025' });
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;

  return (
    <div className="space-y-6 animate-in fade-in" data-testid="teams-page">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-black uppercase tracking-tight">{t('teams')}</h1>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button data-testid="add-team-btn"><Plus className="h-4 w-4 me-2" />{t('addTeam')}</Button>
          </DialogTrigger>
          <DialogContent data-testid="team-dialog">
            <DialogHeader>
              <DialogTitle>{t('addTeam')}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nom *</Label>
                <Input id="name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required data-testid="team-name-input" placeholder="Équipe A, U10, etc." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">{t('category')} *</Label>
                  <Select value={formData.category} onValueChange={(value) => setFormData({...formData, category: value})}>
                    <SelectTrigger data-testid="category-select"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {['U6', 'U8', 'U10', 'U12', 'U14', 'U16'].map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="season">Saison *</Label>
                  <Input id="season" value={formData.season} onChange={(e) => setFormData({...formData, season: e.target.value})} required data-testid="season-input" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="club_id">Club *</Label>
                <Select value={formData.club_id} onValueChange={(value) => setFormData({...formData, club_id: value})} required>
                  <SelectTrigger data-testid="club-select"><SelectValue placeholder="Sélectionner un club" /></SelectTrigger>
                  <SelectContent>
                    {clubs.map(club => <SelectItem key={club.id} value={club.id}>{club.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="coach_id">Entraîneur</Label>
                <Select value={formData.coach_id} onValueChange={(value) => setFormData({...formData, coach_id: value})}>
                  <SelectTrigger data-testid="coach-select"><SelectValue placeholder="Sélectionner un entraîneur" /></SelectTrigger>
                  <SelectContent>
                    {coaches.map(coach => <SelectItem key={coach.id} value={coach.id}>{coach.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>Annuler</Button>
                <Button type="submit" data-testid="submit-team-btn">Ajouter</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {teams.map(team => (
          <Card key={team.id} className="hover:border-primary/50 transition-colors" data-testid="team-card">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">{team.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">{team.category} • {team.season}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-1 text-sm">
                <p><span className="text-muted-foreground">Club:</span> {team.club_name}</p>
                <p><span className="text-muted-foreground">Entraîneur:</span> {team.coach_name || 'Non assigné'}</p>
                <p><span className="text-muted-foreground">Joueurs:</span> {team.player_count}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {teams.length === 0 && (
        <Card><CardContent className="flex flex-col items-center justify-center py-12"><Shield className="h-12 w-12 text-muted-foreground mb-4" /><p className="text-muted-foreground">{t('noData')}</p></CardContent></Card>
      )}
    </div>
  );
}
