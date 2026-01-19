import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Plus, MapPin, Edit, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function FieldsPage() {
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', location: '', map_link: '', capacity: '' });

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => { fetchFields(); }, []);

  const fetchFields = async () => {
    try {
      const response = await axios.get(`${API_URL}/fields`);
      setFields(response.data);
    } catch (error) {
      toast.error('Erreur');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = { ...formData };
      if (data.capacity) data.capacity = parseInt(data.capacity);
      await axios.post(`${API_URL}/fields`, data);
      toast.success('Terrain ajouté');
      setDialogOpen(false);
      setFormData({ name: '', location: '', map_link: '', capacity: '' });
      fetchFields();
    } catch (error) {
      toast.error('Erreur');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce terrain ?')) return;
    try {
      await axios.delete(`${API_URL}/fields/${id}`);
      toast.success('Supprimé');
      fetchFields();
    } catch (error) {
      toast.error('Erreur');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Terrains & Emplacements</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 me-2" />Ajouter Terrain</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Ajouter un Terrain</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Nom *</Label>
                <Input value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required placeholder="Terrain Principal" />
              </div>
              <div className="space-y-2">
                <Label>Emplacement *</Label>
                <Input value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})} required placeholder="Stade Municipal" />
              </div>
              <div className="space-y-2">
                <Label>Lien Google Maps</Label>
                <Input value={formData.map_link} onChange={(e) => setFormData({...formData, map_link: e.target.value})} placeholder="https://maps.google.com/..." />
              </div>
              <div className="space-y-2">
                <Label>Capacité</Label>
                <Input type="number" value={formData.capacity} onChange={(e) => setFormData({...formData, capacity: e.target.value})} placeholder="22" />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
                <Button type="submit">Ajouter</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {fields.map(field => (
          <Card key={field.id}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><MapPin className="h-5 w-5 text-primary" />{field.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <p><strong>Emplacement:</strong> {field.location}</p>
                {field.capacity && <p><strong>Capacité:</strong> {field.capacity} joueurs</p>}
                {field.map_link && <a href={field.map_link} target="_blank" rel="noopener noreferrer" className="text-primary text-xs hover:underline">Voir sur Maps →</a>}
              </div>
              <Button size="sm" variant="destructive" onClick={() => handleDelete(field.id)} className="mt-4 w-full"><Trash2 className="h-3 w-3 me-1" />Supprimer</Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {fields.length === 0 && <Card><CardContent className="py-12 text-center text-muted-foreground">Aucun terrain. Ajoutez-en un ci-dessus.</CardContent></Card>}
    </div>
  );
}
