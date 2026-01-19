import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { Plus, Search, Edit, Trash2, User, FileText, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export default function PlayersPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [players, setPlayers] = useState([]);
  const [playersWithDocs, setPlayersWithDocs] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [docFilter, setDocFilter] = useState('all'); // all, complete, incomplete
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState(null);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    birth_date: '',
    birth_place: '',
    parent_name: '',
    parent_phone: '',
    parent_email: '',
    team_id: '',
    position: '',
    jersey_number: '',
    status: 'active'
  });

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => {
    fetchPlayers();
    fetchTeams();
  }, []);

  const fetchPlayers = async () => {
    try {
      const response = await axios.get(`${API_URL}/players`);
      const playersData = response.data;
      
      // Fetch documents for each player
      const playersWithDocsData = await Promise.all(
        playersData.map(async (player) => {
          try {
            const docsResponse = await axios.get(`${API_URL}/players/${player.id}/documents`);
            return {
              ...player,
              documents: docsResponse.data.documents || [],
              completion_percentage: docsResponse.data.completion_percentage || 0,
              missing_documents: docsResponse.data.missing_documents || []
            };
          } catch (error) {
            return {
              ...player,
              documents: [],
              completion_percentage: 0,
              missing_documents: ['j6', 'photos', 'school_certificate', 'club_commitment', 'birth_certificate']
            };
          }
        })
      );
      
      setPlayers(playersData);
      setPlayersWithDocs(playersWithDocsData);
    } catch (error) {
      console.error('Failed to fetch players:', error);
      toast.error('Erreur lors du chargement des joueurs');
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
      // Clean data - remove empty strings, convert jersey_number to number
      const cleanData = { ...formData };
      if (!cleanData.parent_email || cleanData.parent_email.trim() === '') {
        delete cleanData.parent_email;
      }
      if (!cleanData.team_id || cleanData.team_id === '') {
        delete cleanData.team_id;
      }
      if (!cleanData.position || cleanData.position.trim() === '') {
        delete cleanData.position;
      }
      if (!cleanData.jersey_number || cleanData.jersey_number === '') {
        delete cleanData.jersey_number;
      } else {
        cleanData.jersey_number = parseInt(cleanData.jersey_number);
      }
      
      if (editingPlayer) {
        await axios.put(`${API_URL}/players/${editingPlayer.id}`, cleanData);
        toast.success('Joueur modifié avec succès');
      } else {
        await axios.post(`${API_URL}/players`, cleanData);
        toast.success('Joueur ajouté avec succès');
      }
      setDialogOpen(false);
      resetForm();
      fetchPlayers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Une erreur est survenue');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Voulez-vous vraiment supprimer ce joueur ?')) return;
    try {
      await axios.delete(`${API_URL}/players/${id}`);
      toast.success('Joueur supprimé avec succès');
      fetchPlayers();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const resetForm = () => {
    setFormData({
      first_name: '',
      last_name: '',
      birth_date: '',
      birth_place: '',
      parent_name: '',
      parent_phone: '',
      parent_email: '',
      team_id: '',
      position: '',
      jersey_number: '',
      status: 'active'
    });
    setEditingPlayer(null);
  };

  const openEditDialog = (player) => {
    setEditingPlayer(player);
    setFormData(player);
    setDialogOpen(true);
  };

  const filteredPlayers = players.filter(player => 
    player.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    player.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    player.parent_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in" data-testid="players-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black uppercase tracking-tight">{t('playersList')}</h1>
          <p className="text-muted-foreground mt-2">{players.length} joueur(s) total</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button data-testid="add-player-btn">
              <Plus className="h-4 w-4 me-2" />
              {t('addPlayer')}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="player-dialog">
            <DialogHeader>
              <DialogTitle>{editingPlayer ? t('editPlayer') : t('addPlayer')}</DialogTitle>
              <DialogDescription>Remplissez les informations du joueur</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first_name">{t('firstName')} *</Label>
                  <Input id="first_name" value={formData.first_name} onChange={(e) => setFormData({...formData, first_name: e.target.value})} required data-testid="first-name-input" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last_name">{t('lastName')} *</Label>
                  <Input id="last_name" value={formData.last_name} onChange={(e) => setFormData({...formData, last_name: e.target.value})} required data-testid="last-name-input" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="birth_date">{t('birthDate')} *</Label>
                  <Input id="birth_date" type="date" value={formData.birth_date} onChange={(e) => setFormData({...formData, birth_date: e.target.value})} required data-testid="birth-date-input" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="birth_place">Lieu de naissance *</Label>
                  <Input id="birth_place" value={formData.birth_place} onChange={(e) => setFormData({...formData, birth_place: e.target.value})} required data-testid="birth-place-input" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="parent_name">{t('parentName')} *</Label>
                <Input id="parent_name" value={formData.parent_name} onChange={(e) => setFormData({...formData, parent_name: e.target.value})} required data-testid="parent-name-input" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="parent_phone">{t('parentPhone')} *</Label>
                  <Input id="parent_phone" type="tel" value={formData.parent_phone} onChange={(e) => setFormData({...formData, parent_phone: e.target.value})} required data-testid="parent-phone-input" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="parent_email">Email parent</Label>
                  <Input id="parent_email" type="email" value={formData.parent_email} onChange={(e) => setFormData({...formData, parent_email: e.target.value})} data-testid="parent-email-input" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="team_id">{t('team')}</Label>
                  <Select value={formData.team_id} onValueChange={(value) => setFormData({...formData, team_id: value})}>
                    <SelectTrigger data-testid="team-select">
                      <SelectValue placeholder="Sélectionner une équipe" />
                    </SelectTrigger>
                    <SelectContent>
                      {teams.map(team => <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="position">{t('position')}</Label>
                  <Input id="position" value={formData.position} onChange={(e) => setFormData({...formData, position: e.target.value})} placeholder="Attaquant, Défenseur, etc." data-testid="position-input" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="jersey_number">{t('jerseyNumber')}</Label>
                <Input id="jersey_number" type="number" value={formData.jersey_number} onChange={(e) => setFormData({...formData, jersey_number: e.target.value})} data-testid="jersey-number-input" />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>Annuler</Button>
                <Button type="submit" data-testid="submit-player-btn">{editingPlayer ? 'Modifier' : 'Ajouter'}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder={t('search') + '...'} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="ps-9" data-testid="search-input" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredPlayers.map(player => (
          <Card key={player.id} className="hover:border-primary/50 transition-colors" data-testid="player-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-base">{player.first_name} {player.last_name}</CardTitle>
                  <p className="text-xs text-muted-foreground">{player.team_name || 'Sans équipe'}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-1 text-sm">
                <p><span className="text-muted-foreground">Parent:</span> {player.parent_name}</p>
                <p><span className="text-muted-foreground">Tél:</span> {player.parent_phone}</p>
                {player.position && <p><span className="text-muted-foreground">Position:</span> {player.position}</p>}
                {player.jersey_number && <p><span className="text-muted-foreground">N°:</span> {player.jersey_number}</p>}
              </div>
              <div className="flex gap-2 mt-4">
                <Button size="sm" variant="outline" onClick={() => openEditDialog(player)} data-testid="edit-player-btn">
                  <Edit className="h-4 w-4 me-1" /> Modifier
                </Button>
                <Button size="sm" variant="destructive" onClick={() => handleDelete(player.id)} data-testid="delete-player-btn">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredPlayers.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <User className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">{t('noData')}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
