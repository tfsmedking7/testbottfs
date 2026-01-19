import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useLanguage } from '@/contexts/LanguageContext';
import { Plus, Trophy, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

export default function MatchesPage() {
  const { t } = useLanguage();
  const [matches, setMatches] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    team_id: '',
    opponent: '',
    match_date: '',
    match_time: '',
    location: '',
    competition: '',
    match_type: 'friendly',
    home_away: 'home'
  });

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => {
    fetchMatches();
    fetchTeams();
  }, []);

  const fetchMatches = async () => {
    try {
      const response = await axios.get(`${API_URL}/matches`);
      setMatches(response.data);
    } catch (error) {
      toast.error('Erreur lors du chargement des matchs');
    } finally {
      setLoading(false);
    }
  };

  const fetchTeams = async () => {
    try {
      const response = await axios.get(`${API_URL}/teams`);
      setTeams(response.data);
    } catch (error) {
      console.error('Failed to fetch teams:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/matches`, formData);
      toast.success('Match créé avec succès');
      setDialogOpen(false);
      resetForm();
      fetchMatches();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Une erreur est survenue');
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      team_id: '',
      opponent: '',
      match_date: '',
      match_time: '',
      location: '',
      competition: '',
      match_type: 'friendly',
      home_away: 'home'
    });
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;

  return (
    <div className="space-y-6 animate-in fade-in" data-testid="matches-page">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-black uppercase tracking-tight">{t('matchesList')}</h1>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button data-testid="add-match-btn"><Plus className="h-4 w-4 me-2" />{t('createMatch')}</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl" data-testid="match-dialog">
            <DialogHeader>
              <DialogTitle>{t('createMatch')}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Titre *</Label>
                <Input id="title" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} required data-testid="title-input" placeholder="Match amical U12" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="team_id">Équipe *</Label>
                  <Select value={formData.team_id} onValueChange={(value) => setFormData({...formData, team_id: value})} required>
                    <SelectTrigger data-testid="team-select"><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                    <SelectContent>
                      {teams.map(team => <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="opponent">Adversaire *</Label>
                  <Input id="opponent" value={formData.opponent} onChange={(e) => setFormData({...formData, opponent: e.target.value})} required data-testid="opponent-input" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="match_date">Date *</Label>
                  <Input id="match_date" type="date" value={formData.match_date} onChange={(e) => setFormData({...formData, match_date: e.target.value})} required data-testid="match-date-input" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="match_time">Heure *</Label>
                  <Input id="match_time" type="time" value={formData.match_time} onChange={(e) => setFormData({...formData, match_time: e.target.value})} required data-testid="match-time-input" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Lieu *</Label>
                <Input id="location" value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})} required data-testid="location-input" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="match_type">Type *</Label>
                  <Select value={formData.match_type} onValueChange={(value) => setFormData({...formData, match_type: value})}>
                    <SelectTrigger data-testid="match-type-select"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="friendly">Amical</SelectItem>
                      <SelectItem value="league">Championnat</SelectItem>
                      <SelectItem value="cup">Coupe</SelectItem>
                      <SelectItem value="tournament">Tournoi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="home_away">Domicile/Extérieur *</Label>
                  <Select value={formData.home_away} onValueChange={(value) => setFormData({...formData, home_away: value})}>
                    <SelectTrigger data-testid="home-away-select"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="home">Domicile</SelectItem>
                      <SelectItem value="away">Extérieur</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="competition">Compétition</Label>
                <Input id="competition" value={formData.competition} onChange={(e) => setFormData({...formData, competition: e.target.value})} data-testid="competition-input" />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>Annuler</Button>
                <Button type="submit" data-testid="submit-match-btn">Créer</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {matches.map(match => (
          <Card key={match.id} className={`hover:border-primary/50 transition-colors ${match.status === 'scheduled' ? 'border-green-500/30' : ''}`} data-testid="match-card">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Trophy className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1">
                  <CardTitle className="text-base">{match.title}</CardTitle>
                  <p className="text-sm text-muted-foreground capitalize">{match.match_type}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <p className="font-semibold">{match.team_name} vs {match.opponent}</p>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>{new Date(match.match_date).toLocaleDateString()} à {match.match_time}</span>
                </div>
                <p className="text-muted-foreground">{match.location}</p>
                <div className="pt-2">
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    match.status === 'scheduled' ? 'bg-green-100 text-green-700' :
                    match.status === 'finished' ? 'bg-blue-100 text-blue-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {match.status === 'scheduled' ? 'Programmé' : 
                     match.status === 'finished' ? 'Terminé' : match.status}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {matches.length === 0 && (
        <Card><CardContent className="flex flex-col items-center justify-center py-12"><Trophy className="h-12 w-12 text-muted-foreground mb-4" /><p className="text-muted-foreground">{t('noData')}</p></CardContent></Card>
      )}
    </div>
  );
}
