import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Plus, Clock, MapPin, User, Edit, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

export default function ProgramsPage() {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    category: 'U10',
    season: '2024-2025',
    description: '',
    schedule: {},
    active: true
  });

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => { fetchPrograms(); }, []);

  const fetchPrograms = async () => {
    try {
      const response = await axios.get(`${API_URL}/programs`);
      setPrograms(response.data);
    } catch (error) {
      toast.error('Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/programs`, formData);
      toast.success('Programme créé avec succès');
      setDialogOpen(false);
      resetForm();
      fetchPrograms();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erreur');
    }
  };

  const resetForm = () => {
    setFormData({ name: '', category: 'U10', season: '2024-2025', description: '', schedule: {}, active: true });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce programme ?')) return;
    try {
      await axios.delete(`${API_URL}/programs/${id}`);
      toast.success('Programme supprimé');
      fetchPrograms();
    } catch (error) {
      toast.error('Erreur');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;

  return (
    <div className="space-y-6" data-testid="programs-page">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-black uppercase">Programmes d'Entraînement</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 me-2" />Nouveau Programme</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Créer un Programme</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Nom *</Label>
                <Input value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Catégorie *</Label>
                  <Select value={formData.category} onValueChange={(v) => setFormData({...formData, category: v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {['U6', 'U8', 'U10', 'U12', 'U14', 'U16'].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Saison *</Label>
                  <Input value={formData.season} onChange={(e) => setFormData({...formData, season: e.target.value})} required />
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
        {programs.map(program => (
          <Card key={program.id}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{program.name}</span>
                {program.active && <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">Actif</span>}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <p><strong>Catégorie:</strong> {program.category}</p>
                <p><strong>Saison:</strong> {program.season}</p>
                {program.description && <p className="text-muted-foreground">{program.description}</p>}
              </div>
              <div className="flex gap-2 mt-4">
                <Button size="sm" variant="outline" className="flex-1"><Edit className="h-3 w-3 me-1" />Modifier</Button>
                <Button size="sm" variant="destructive" onClick={() => handleDelete(program.id)}><Trash2 className="h-3 w-3" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {programs.length === 0 && (
        <Card><CardContent className="flex flex-col items-center justify-center py-12"><p className="text-muted-foreground">Aucun programme. Créez-en un ci-dessus.</p></CardContent></Card>
      )}
    </div>
  );
}
