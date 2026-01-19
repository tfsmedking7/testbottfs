import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Plus, Trophy, Edit, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

export default function CompetitionsPage() {
  const [competitions, setCompetitions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    type: 'league',
    season: '2024-2025',
    start_date: '',
    end_date: '',
    description: ''
  });

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => { fetchCompetitions(); }, []);

  const fetchCompetitions = async () => {
    try {
      const response = await axios.get(`${API_URL}/competitions`);
      setCompetitions(response.data);
    } catch (error) {
      toast.error('Erreur');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/competitions`, formData);
      toast.success('Compétition créée');
      setDialogOpen(false);
      resetForm();
      fetchCompetitions();
    } catch (error) {
      toast.error('Erreur');
    }
  };

  const resetForm = () => {
    setFormData({ name: '', type: 'league', season: '2024-2025', start_date: '', end_date: '', description: '' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer cette compétition ?')) return;
    try {
      await axios.delete(`${API_URL}/competitions/${id}`);
      toast.success('Supprimé');
      fetchCompetitions();
    } catch (error) {
      toast.error('Erreur');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;

  return (
    <div className="space-y-6" data-testid="competitions-page">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-black uppercase">Compétitions</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 me-2" />Nouvelle Compétition</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Créer une Compétition</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Nom *</Label>
                <Input value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required placeholder="Championnat Régional U12" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Type *</Label>
                  <Select value={formData.type} onValueChange={(v) => setFormData({...formData, type: v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="league">Championnat</SelectItem>
                      <SelectItem value="cup">Coupe</SelectItem>
                      <SelectItem value="tournament">Tournoi</SelectItem>
                      <SelectItem value="friendly">Amical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Saison *</Label>
                  <Input value={formData.season} onChange={(e) => setFormData({...formData, season: e.target.value})} required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date début *</Label>
                  <Input type="date" value={formData.start_date} onChange={(e) => setFormData({...formData, start_date: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <Label>Date fin</Label>
                  <Input type="date" value={formData.end_date} onChange={(e) => setFormData({...formData, end_date: e.target.value})} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} rows={3} />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
                <Button type="submit">Créer</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {competitions.map(comp => (
          <Card key={comp.id}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-primary" />
                {comp.name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <p><strong>Type:</strong> <span className="capitalize">{comp.type}</span></p>
                <p><strong>Saison:</strong> {comp.season}</p>
                <p><strong>Début:</strong> {new Date(comp.start_date).toLocaleDateString()}</p>
                {comp.end_date && <p><strong>Fin:</strong> {new Date(comp.end_date).toLocaleDateString()}</p>}
                <p><strong>Matchs:</strong> {comp.match_count || 0}</p>
                {comp.description && <p className="text-muted-foreground mt-2">{comp.description}</p>}
              </div>
              <div className="flex gap-2 mt-4">
                <Button size="sm" variant="outline" className="flex-1"><Edit className="h-3 w-3 me-1" />Modifier</Button>
                <Button size="sm" variant="destructive" onClick={() => handleDelete(comp.id)}><Trash2 className="h-3 w-3" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {competitions.length === 0 && (
        <Card><CardContent className="flex flex-col items-center justify-center py-12"><Trophy className="h-12 w-12 text-muted-foreground mb-4" /><p className="text-muted-foreground">Aucune compétition. Créez-en une ci-dessus.</p></CardContent></Card>
      )}
    </div>
  );
}
