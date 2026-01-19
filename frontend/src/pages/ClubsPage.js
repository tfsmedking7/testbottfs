import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useLanguage } from '@/contexts/LanguageContext';
import { Plus, Edit, Trash2, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function ClubsPage() {
  const { t } = useLanguage();
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingClub, setEditingClub] = useState(null);
  const [formData, setFormData] = useState({ name: '', city: '', country: 'Maroc', description: '' });

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => { fetchClubs(); }, []);

  const fetchClubs = async () => {
    try {
      const response = await axios.get(`${API_URL}/clubs`);
      setClubs(response.data);
    } catch (error) {
      toast.error('Erreur lors du chargement des clubs');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingClub) {
        await axios.put(`${API_URL}/clubs/${editingClub.id}`, formData);
        toast.success('Club modifié avec succès');
      } else {
        await axios.post(`${API_URL}/clubs`, formData);
        toast.success('Club ajouté avec succès');
      }
      setDialogOpen(false);
      resetForm();
      fetchClubs();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Une erreur est survenue');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Voulez-vous vraiment supprimer ce club ?')) return;
    try {
      await axios.delete(`${API_URL}/clubs/${id}`);
      toast.success('Club supprimé avec succès');
      fetchClubs();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const resetForm = () => {
    setFormData({ name: '', city: '', country: 'Maroc', description: '' });
    setEditingClub(null);
  };

  const openEditDialog = (club) => {
    setEditingClub(club);
    setFormData(club);
    setDialogOpen(true);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;

  return (
    <div className="space-y-6 animate-in fade-in" data-testid="clubs-page">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-black uppercase tracking-tight">{t('clubsList')}</h1>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button data-testid="add-club-btn"><Plus className="h-4 w-4 me-2" />Ajouter un club</Button>
          </DialogTrigger>
          <DialogContent data-testid="club-dialog">
            <DialogHeader>
              <DialogTitle>{editingClub ? 'Modifier le club' : 'Ajouter un club'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nom *</Label>
                <Input id="name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required data-testid="club-name-input" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">Ville *</Label>
                  <Input id="city" value={formData.city} onChange={(e) => setFormData({...formData, city: e.target.value})} required data-testid="club-city-input" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="country">Pays *</Label>
                  <Input id="country" value={formData.country} onChange={(e) => setFormData({...formData, country: e.target.value})} required data-testid="club-country-input" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input id="description" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} data-testid="club-description-input" />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>Annuler</Button>
                <Button type="submit" data-testid="submit-club-btn">{editingClub ? 'Modifier' : 'Ajouter'}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {clubs.map(club => (
          <Card key={club.id} className="hover:border-primary/50 transition-colors" data-testid="club-card">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Building2 className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">{club.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">{club.city}, {club.country}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {club.description && <p className="text-sm text-muted-foreground mb-4">{club.description}</p>}
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => openEditDialog(club)} data-testid="edit-club-btn"><Edit className="h-4 w-4 me-1" />Modifier</Button>
                <Button size="sm" variant="destructive" onClick={() => handleDelete(club.id)} data-testid="delete-club-btn"><Trash2 className="h-4 w-4" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {clubs.length === 0 && (
        <Card><CardContent className="flex flex-col items-center justify-center py-12"><Building2 className="h-12 w-12 text-muted-foreground mb-4" /><p className="text-muted-foreground">{t('noData')}</p></CardContent></Card>
      )}
    </div>
  );
}
