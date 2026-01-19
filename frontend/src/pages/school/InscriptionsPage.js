import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { UserPlus, CheckCircle, XCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

export default function InscriptionsPage() {
  const [inscriptions, setInscriptions] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approveDialog, setApproveDialog] = useState(false);
  const [rejectDialog, setRejectDialog] = useState(false);
  const [selectedInscription, setSelectedInscription] = useState(null);
  const [selectedTeam, setSelectedTeam] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => { fetchInscriptions(); fetchTeams(); }, []);

  const fetchInscriptions = async () => {
    try {
      const response = await axios.get(`${API_URL}/inscriptions`);
      setInscriptions(response.data);
    } catch (error) {
      toast.error('Erreur');
    } finally {
      setLoading(false);
    }
  };

  const fetchTeams = async () => {
    try {
      const response = await axios.get(`${API_URL}/teams`);
      setTeams(response.data);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleApprove = async () => {
    if (!selectedTeam) {
      toast.error('Sélectionnez une équipe');
      return;
    }
    try {
      await axios.put(`${API_URL}/inscriptions/${selectedInscription.id}/approve?team_id=${selectedTeam}`);
      toast.success('Inscription approuvée et joueur créé');
      setApproveDialog(false);
      setSelectedInscription(null);
      setSelectedTeam('');
      fetchInscriptions();
    } catch (error) {
      toast.error('Erreur');
    }
  };

  const handleReject = async () => {
    if (!rejectionReason) {
      toast.error('Indiquez une raison');
      return;
    }
    try {
      await axios.put(`${API_URL}/inscriptions/${selectedInscription.id}/reject?reason=${encodeURIComponent(rejectionReason)}`);
      toast.success('Inscription rejetée');
      setRejectDialog(false);
      setSelectedInscription(null);
      setRejectionReason('');
      fetchInscriptions();
    } catch (error) {
      toast.error('Erreur');
    }
  };

  const stats = {
    pending: inscriptions.filter(i => i.status === 'pending').length,
    approved: inscriptions.filter(i => i.status === 'approved').length,
    rejected: inscriptions.filter(i => i.status === 'rejected').length
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;

  return (
    <div className="space-y-6" data-testid="inscriptions-page">
      <h1 className="text-4xl font-black uppercase">Inscriptions</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">En Attente</p><p className="text-2xl font-bold text-orange-600">{stats.pending}</p></div><Clock className="h-8 w-8 text-orange-600/20" /></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Approuvées</p><p className="text-2xl font-bold text-green-600">{stats.approved}</p></div><CheckCircle className="h-8 w-8 text-green-600/20" /></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Rejetées</p><p className="text-2xl font-bold text-red-600">{stats.rejected}</p></div><XCircle className="h-8 w-8 text-red-600/20" /></div></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Liste des Inscriptions</CardTitle></CardHeader>
        <CardContent className="p-0">
          {inscriptions.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow><TableHead>Nom</TableHead><TableHead>Parent</TableHead><TableHead>Téléphone</TableHead><TableHead>Catégorie</TableHead><TableHead>Date</TableHead><TableHead>Statut</TableHead><TableHead>Actions</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {inscriptions.map(inscription => (
                  <TableRow key={inscription.id}>
                    <TableCell className="font-medium">{inscription.first_name} {inscription.last_name}</TableCell>
                    <TableCell>{inscription.parent_name}</TableCell>
                    <TableCell>{inscription.parent_phone}</TableCell>
                    <TableCell>{inscription.desired_category}</TableCell>
                    <TableCell>{new Date(inscription.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge variant={inscription.status === 'pending' ? 'secondary' : inscription.status === 'approved' ? 'default' : 'destructive'}>
                        {inscription.status === 'pending' && 'En attente'}
                        {inscription.status === 'approved' && 'Approuvée'}
                        {inscription.status === 'rejected' && 'Rejetée'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {inscription.status === 'pending' && (
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => { setSelectedInscription(inscription); setApproveDialog(true); }}><CheckCircle className="h-3 w-3 me-1" />Approuver</Button>
                          <Button size="sm" variant="destructive" onClick={() => { setSelectedInscription(inscription); setRejectDialog(true); }}><XCircle className="h-3 w-3 me-1" />Rejeter</Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="flex flex-col items-center justify-center py-12"><UserPlus className="h-12 w-12 text-muted-foreground mb-4" /><p className="text-muted-foreground">Aucune inscription</p></div>
          )}
        </CardContent>
      </Card>

      <Dialog open={approveDialog} onOpenChange={setApproveDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Approuver l'Inscription</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p>Joueur: <strong>{selectedInscription?.first_name} {selectedInscription?.last_name}</strong></p>
            <div className="space-y-2">
              <Label>Assigner à l'équipe *</Label>
              <Select value={selectedTeam} onValueChange={setSelectedTeam}>
                <SelectTrigger><SelectValue placeholder="Sélectionner une équipe" /></SelectTrigger>
                <SelectContent>
                  {teams.map(team => <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveDialog(false)}>Annuler</Button>
            <Button onClick={handleApprove}>Approuver et Créer Joueur</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={rejectDialog} onOpenChange={setRejectDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Rejeter l'Inscription</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p>Joueur: <strong>{selectedInscription?.first_name} {selectedInscription?.last_name}</strong></p>
            <div className="space-y-2">
              <Label>Raison du rejet *</Label>
              <Textarea value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} placeholder="Indiquez la raison..." rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialog(false)}>Annuler</Button>
            <Button variant="destructive" onClick={handleReject}>Rejeter</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
