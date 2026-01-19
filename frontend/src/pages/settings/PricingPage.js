import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Plus, DollarSign, Edit, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

export default function PricingPage() {
  const [pricing, setPricing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ category: 'U10', monthly_fee: '', registration_fee: '', season: '2024-2025' });

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => { fetchPricing(); }, []);

  const fetchPricing = async () => {
    try {
      const response = await axios.get(`${API_URL}/pricing`);
      setPricing(response.data);
    } catch (error) {
      toast.error('Erreur');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = { ...formData, monthly_fee: parseFloat(formData.monthly_fee), registration_fee: parseFloat(formData.registration_fee) };
      await axios.post(`${API_URL}/pricing`, data);
      toast.success('Tarif ajouté');
      setDialogOpen(false);
      setFormData({ category: 'U10', monthly_fee: '', registration_fee: '', season: '2024-2025' });
      fetchPricing();
    } catch (error) {
      toast.error('Erreur');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce tarif ?')) return;
    try {
      await axios.delete(`${API_URL}/pricing/${id}`);
      toast.success('Supprimé');
      fetchPricing();
    } catch (error) {
      toast.error('Erreur');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Tarifs & Frais</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 me-2" />Ajouter Tarif</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Ajouter un Tarif</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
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
                <Label>Frais mensuel (MAD) *</Label>
                <Input type="number" step="0.01" value={formData.monthly_fee} onChange={(e) => setFormData({...formData, monthly_fee: e.target.value})} required placeholder="300.00" />
              </div>
              <div className="space-y-2">
                <Label>Frais d'inscription (MAD) *</Label>
                <Input type="number" step="0.01" value={formData.registration_fee} onChange={(e) => setFormData({...formData, registration_fee: e.target.value})} required placeholder="150.00" />
              </div>
              <div className="space-y-2">
                <Label>Saison *</Label>
                <Input value={formData.season} onChange={(e) => setFormData({...formData, season: e.target.value})} required placeholder="2024-2025" />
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
        {pricing.map(price => (
          <Card key={price.id}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><DollarSign className="h-5 w-5 text-primary" />{price.category}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <p><strong>Mensuel:</strong> {price.monthly_fee.toFixed(2)} MAD</p>
                <p><strong>Inscription:</strong> {price.registration_fee.toFixed(2)} MAD</p>
                <p><strong>Saison:</strong> {price.season}</p>
              </div>
              <Button size="sm" variant="destructive" onClick={() => handleDelete(price.id)} className="mt-4 w-full"><Trash2 className="h-3 w-3 me-1" />Supprimer</Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {pricing.length === 0 && <Card><CardContent className="py-12 text-center text-muted-foreground">Aucun tarif. Ajoutez-en un ci-dessus.</CardContent></Card>}
    </div>
  );
}
