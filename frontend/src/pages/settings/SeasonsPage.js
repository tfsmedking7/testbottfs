import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Plus, Calendar, CheckCircle, Edit, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';

export default function SeasonsPage() {
  const [seasons, setSeasons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', start_date: '', end_date: '', is_current: false });

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => { fetchSeasons(); }, []);

  const fetchSeasons = async () => {
    try {
      const response = await axios.get(`${API_URL}/seasons`);
      setSeasons(response.data);
    } catch (error) {
      toast.error('Erreur');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/seasons`, formData);
      toast.success('Saison créée');
      setDialogOpen(false);
      setFormData({ name: '', start_date: '', end_date: '', is_current: false });
      fetchSeasons();
    } catch (error) {
      toast.error('Erreur');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer cette saison ?')) return;
    try {
      await axios.delete(`${API_URL}/seasons/${id}`);
      toast.success('Supprimé');
      fetchSeasons();
    } catch (error) {
      toast.error('Erreur');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Saisons</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 me-2" />Nouvelle Saison</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Créer une Saison</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Nom *</Label>
                <Input value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required placeholder="2024-2025" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date début *</Label>
                  <Input type="date" value={formData.start_date} onChange={(e) => setFormData({...formData, start_date: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <Label>Date fin *</Label>
                  <Input type="date" value={formData.end_date} onChange={(e) => setFormData({...formData, end_date: e.target.value})} required />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <Label>Saison active</Label>
                <Switch checked={formData.is_current} onCheckedChange={(checked) => setFormData({...formData, is_current: checked})} />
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
        {seasons.map(season => (
          <Card key={season.id} className={season.is_current ? 'border-primary' : ''}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2"><Calendar className="h-5 w-5" />{season.name}</span>
                {season.is_current && <CheckCircle className="h-5 w-5 text-green-600" />}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <p><strong>Début:</strong> {new Date(season.start_date).toLocaleDateString()}</p>
                <p><strong>Fin:</strong> {new Date(season.end_date).toLocaleDateString()}</p>
                {season.is_current && <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">Saison Active</span>}
              </div>
              <Button size="sm" variant="destructive" onClick={() => handleDelete(season.id)} className="mt-4 w-full"><Trash2 className="h-3 w-3 me-1" />Supprimer</Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {seasons.length === 0 && <Card><CardContent className="py-12 text-center text-muted-foreground">Aucune saison. Créez-en une ci-dessus.</CardContent></Card>}
    </div>
  );
}
