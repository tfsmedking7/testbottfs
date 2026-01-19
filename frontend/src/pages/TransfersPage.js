import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useLanguage } from '@/contexts/LanguageContext';
import { Plus, ArrowRight, History, User, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

export default function TransfersPage() {
  const { t } = useLanguage();
  const [transfers, setTransfers] = useState([]);
  const [players, setPlayers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    player_id: '',
    from_team_id: '',
    to_team_id: '',
    transfer_date: new Date().toISOString().split('T')[0],
    reason: ''
  });

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => {
    fetchTransfers();
    fetchPlayers();
    fetchTeams();
  }, []);

  const fetchTransfers = async () => {
    try {
      const response = await axios.get(`${API_URL}/transfers`);
      setTransfers(response.data);
    } catch (error) {
      console.error('Failed to fetch transfers:', error);
      toast.error('Erreur lors du chargement des transferts');
    } finally {
      setLoading(false);
    }
  };

  const fetchPlayers = async () => {
    try {
      const response = await axios.get(`${API_URL}/players`);
      setPlayers(response.data);
    } catch (error) {
      console.error('Failed to fetch players:', error);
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
    
    if (formData.from_team_id === formData.to_team_id) {
      toast.error('L\'équipe de destination doit être différente de l\'équipe d\'origine');
      return;
    }

    try {
      await axios.post(`${API_URL}/transfers`, formData);
      toast.success('Transfert créé avec succès');
      setDialogOpen(false);
      resetForm();
      fetchTransfers();
      fetchPlayers(); // Refresh to update team assignments
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Une erreur est survenue');
    }
  };

  const resetForm = () => {
    setFormData({
      player_id: '',
      from_team_id: '',
      to_team_id: '',
      transfer_date: new Date().toISOString().split('T')[0],
      reason: ''
    });
  };

  const handlePlayerChange = (playerId) => {
    const player = players.find(p => p.id === playerId);
    if (player) {
      setFormData(prev => ({ 
        ...prev, 
        player_id: playerId, 
        from_team_id: player.team_id || '' 
      }));
    } else {
      setFormData(prev => ({ ...prev, player_id: playerId }));
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in" data-testid="transfers-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black uppercase tracking-tight">{t('transfers')}</h1>
          <p className="text-muted-foreground mt-2">{transfers.length} transfert(s) total</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button data-testid="add-transfer-btn">
              <Plus className="h-4 w-4 me-2" />
              Nouveau Transfert
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg" data-testid="transfer-dialog">
            <DialogHeader>
              <DialogTitle>Créer un Transfert</DialogTitle>
              <DialogDescription>Transférer un joueur vers une nouvelle équipe</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="player_id">Joueur *</Label>
                <Select value={formData.player_id} onValueChange={handlePlayerChange} required>
                  <SelectTrigger data-testid="player-select">
                    <SelectValue placeholder="Sélectionner un joueur" />
                  </SelectTrigger>
                  <SelectContent>
                    {players.map(player => (
                      <SelectItem key={player.id} value={player.id}>
                        {player.first_name} {player.last_name} {player.team_name ? `(${player.team_name})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="from_team_id">Équipe d'origine</Label>
                <Select value={formData.from_team_id || "none"} onValueChange={(value) => setFormData({...formData, from_team_id: value === "none" ? "" : value})}>
                  <SelectTrigger data-testid="from-team-select">
                    <SelectValue placeholder="Équipe actuelle" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Aucune équipe</SelectItem>
                    {teams.map(team => (
                      <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="to_team_id">Équipe de destination *</Label>
                <Select value={formData.to_team_id} onValueChange={(value) => setFormData({...formData, to_team_id: value})} required>
                  <SelectTrigger data-testid="to-team-select">
                    <SelectValue placeholder="Sélectionner l'équipe de destination" />
                  </SelectTrigger>
                  <SelectContent>
                    {teams.map(team => (
                      <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="transfer_date">Date du transfert *</Label>
                <Input
                  id="transfer_date"
                  type="date"
                  value={formData.transfer_date}
                  onChange={(e) => setFormData({...formData, transfer_date: e.target.value})}
                  required
                  data-testid="transfer-date-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reason">Raison</Label>
                <Textarea
                  id="reason"
                  value={formData.reason}
                  onChange={(e) => setFormData({...formData, reason: e.target.value})}
                  placeholder="Raison du transfert..."
                  rows={3}
                  data-testid="reason-input"
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>Annuler</Button>
                <Button type="submit" data-testid="submit-transfer-btn">Créer le Transfert</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Transfers Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Historique des Transferts
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {transfers.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Joueur</TableHead>
                    <TableHead>Équipe d'origine</TableHead>
                    <TableHead className="text-center">→</TableHead>
                    <TableHead>Équipe de destination</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Raison</TableHead>
                    <TableHead>Approuvé par</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transfers.map(transfer => (
                    <TableRow key={transfer.id} data-testid="transfer-row">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          {transfer.player_name}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-muted-foreground" />
                          {transfer.from_team_name || 'Aucune équipe'}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <ArrowRight className="h-5 w-5 mx-auto text-primary" />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-primary" />
                          <span className="font-semibold text-primary">{transfer.to_team_name}</span>
                        </div>
                      </TableCell>
                      <TableCell>{new Date(transfer.transfer_date).toLocaleDateString()}</TableCell>
                      <TableCell className="max-w-xs truncate">{transfer.reason || '-'}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {transfer.approved_by || 'Système'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12">
              <History className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Aucun transfert enregistré</p>
              <p className="text-sm text-muted-foreground mt-1">Créez votre premier transfert ci-dessus</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Transferts</p>
                <p className="text-2xl font-bold">{transfers.length}</p>
              </div>
              <History className="h-8 w-8 text-primary/20" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Ce Mois</p>
                <p className="text-2xl font-bold">
                  {transfers.filter(t => 
                    new Date(t.transfer_date).getMonth() === new Date().getMonth() &&
                    new Date(t.transfer_date).getFullYear() === new Date().getFullYear()
                  ).length}
                </p>
              </div>
              <ArrowRight className="h-8 w-8 text-primary/20" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Joueurs Transférés</p>
                <p className="text-2xl font-bold">
                  {new Set(transfers.map(t => t.player_id)).size}
                </p>
              </div>
              <User className="h-8 w-8 text-primary/20" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
