import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useLanguage } from '@/contexts/LanguageContext';
import { Plus, FileText, CheckCircle, XCircle, AlertCircle, Calendar, DollarSign, Edit, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export default function ContractsPage() {
  const { t } = useLanguage();
  const [contracts, setContracts] = useState([]);
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingContract, setEditingContract] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [formData, setFormData] = useState({
    player_id: '',
    start_date: '',
    end_date: '',
    monthly_fee: '',
    contract_type: 'seasonal',
    notes: ''
  });

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => {
    fetchContracts();
    fetchPlayers();
  }, []);

  const fetchContracts = async () => {
    try {
      const response = await axios.get(`${API_URL}/contracts`);
      setContracts(response.data);
    } catch (error) {
      console.error('Failed to fetch contracts:', error);
      toast.error('Erreur lors du chargement des contrats');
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate dates
    if (new Date(formData.end_date) <= new Date(formData.start_date)) {
      toast.error('La date de fin doit être après la date de début');
      return;
    }

    try {
      if (editingContract) {
        await axios.put(`${API_URL}/contracts/${editingContract.id}`, formData);
        toast.success('Contrat modifié avec succès');
      } else {
        await axios.post(`${API_URL}/contracts`, formData);
        toast.success('Contrat créé avec succès');
      }
      setDialogOpen(false);
      resetForm();
      fetchContracts();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Une erreur est survenue');
    }
  };

  const resetForm = () => {
    setFormData({
      player_id: '',
      start_date: '',
      end_date: '',
      monthly_fee: '',
      contract_type: 'seasonal',
      notes: ''
    });
    setEditingContract(null);
  };

  const handleEdit = (contract) => {
    setEditingContract(contract);
    setFormData({
      player_id: contract.player_id,
      start_date: contract.start_date,
      end_date: contract.end_date,
      monthly_fee: contract.monthly_fee.toString(),
      contract_type: contract.contract_type,
      notes: contract.notes || ''
    });
    setDialogOpen(true);
  };

  const handleDelete = async (contractId) => {
    if (!window.confirm('Voulez-vous vraiment supprimer ce contrat ?')) return;

    try {
      await axios.delete(`${API_URL}/contracts/${contractId}`);
      toast.success('Contrat supprimé avec succès');
      fetchContracts();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const getContractStatus = (contract) => {
    const today = new Date();
    const endDate = new Date(contract.end_date);
    const startDate = new Date(contract.start_date);
    const daysUntilExpiry = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));

    if (today > endDate) {
      return { status: 'expired', label: 'Expiré', color: 'destructive', icon: XCircle };
    } else if (today < startDate) {
      return { status: 'pending', label: 'En attente', color: 'secondary', icon: AlertCircle };
    } else if (daysUntilExpiry <= 30) {
      return { status: 'expiring', label: 'À renouveler', color: 'warning', icon: AlertCircle };
    } else {
      return { status: 'active', label: 'Actif', color: 'default', icon: CheckCircle };
    }
  };

  const filteredContracts = contracts.filter(contract => {
    if (filterStatus === 'all') return true;
    const status = getContractStatus(contract).status;
    return status === filterStatus;
  });

  const stats = {
    total: contracts.length,
    active: contracts.filter(c => getContractStatus(c).status === 'active').length,
    expiring: contracts.filter(c => getContractStatus(c).status === 'expiring').length,
    expired: contracts.filter(c => getContractStatus(c).status === 'expired').length
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in" data-testid="contracts-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black uppercase tracking-tight">{t('contracts')}</h1>
          <p className="text-muted-foreground mt-2">{contracts.length} contrat(s) total</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button data-testid="add-contract-btn">
              <Plus className="h-4 w-4 me-2" />
              Nouveau Contrat
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg" data-testid="contract-dialog">
            <DialogHeader>
              <DialogTitle>{editingContract ? 'Modifier le Contrat' : 'Créer un Contrat'}</DialogTitle>
              <DialogDescription>Définir les termes du contrat pour un joueur</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="player_id">Joueur *</Label>
                <Select value={formData.player_id} onValueChange={(value) => setFormData({...formData, player_id: value})} required>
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

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start_date">Date de début *</Label>
                  <Input
                    id="start_date"
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({...formData, start_date: e.target.value})}
                    required
                    data-testid="start-date-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end_date">Date de fin *</Label>
                  <Input
                    id="end_date"
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({...formData, end_date: e.target.value})}
                    required
                    data-testid="end-date-input"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="monthly_fee">Frais mensuel (MAD) *</Label>
                <Input
                  id="monthly_fee"
                  type="number"
                  step="0.01"
                  value={formData.monthly_fee}
                  onChange={(e) => setFormData({...formData, monthly_fee: e.target.value})}
                  required
                  data-testid="monthly-fee-input"
                  placeholder="300.00"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contract_type">Type de contrat *</Label>
                <Select value={formData.contract_type} onValueChange={(value) => setFormData({...formData, contract_type: value})}>
                  <SelectTrigger data-testid="contract-type-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="seasonal">Saisonnier</SelectItem>
                    <SelectItem value="monthly">Mensuel</SelectItem>
                    <SelectItem value="annual">Annuel</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  placeholder="Conditions spéciales, clauses, etc."
                  rows={3}
                  data-testid="notes-input"
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>Annuler</Button>
                <Button type="submit" data-testid="submit-contract-btn">
                  {editingContract ? 'Modifier' : 'Créer'} le Contrat
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="cursor-pointer hover:border-primary/50 transition-colors" onClick={() => setFilterStatus('all')}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Contrats</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <FileText className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:border-green-500 transition-colors" onClick={() => setFilterStatus('active')}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Actifs</p>
                <p className="text-2xl font-bold text-green-600">{stats.active}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600/20" />
            </div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:border-orange-500 transition-colors" onClick={() => setFilterStatus('expiring')}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">À Renouveler</p>
                <p className="text-2xl font-bold text-orange-600">{stats.expiring}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-orange-600/20" />
            </div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:border-red-500 transition-colors" onClick={() => setFilterStatus('expired')}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Expirés</p>
                <p className="text-2xl font-bold text-red-600">{stats.expired}</p>
              </div>
              <XCircle className="h-8 w-8 text-red-600/20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      {filterStatus !== 'all' && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Filtre actif:</span>
          <Badge variant="outline" className="cursor-pointer" onClick={() => setFilterStatus('all')}>
            {filterStatus === 'active' && 'Contrats Actifs'}
            {filterStatus === 'expiring' && 'À Renouveler'}
            {filterStatus === 'expired' && 'Expirés'}
            <span className="ms-2">×</span>
          </Badge>
        </div>
      )}

      {/* Contracts Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Liste des Contrats
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {filteredContracts.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Joueur</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Période</TableHead>
                    <TableHead>Frais Mensuel</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredContracts.map(contract => {
                    const statusInfo = getContractStatus(contract);
                    const StatusIcon = statusInfo.icon;
                    return (
                      <TableRow key={contract.id} data-testid="contract-row">
                        <TableCell className="font-medium">
                          {contract.player_name}
                        </TableCell>
                        <TableCell className="capitalize">{contract.contract_type}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm">
                            <Calendar className="h-3 w-3 text-muted-foreground" />
                            {new Date(contract.start_date).toLocaleDateString()} - {new Date(contract.end_date).toLocaleDateString()}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 font-semibold">
                            <DollarSign className="h-3 w-3" />
                            {contract.monthly_fee.toFixed(2)} MAD
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant={statusInfo.color}
                            className="flex items-center gap-1 w-fit"
                          >
                            <StatusIcon className="h-3 w-3" />
                            {statusInfo.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                          {contract.notes || '-'}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEdit(contract)}
                              data-testid="edit-contract-btn"
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDelete(contract.id)}
                              data-testid="delete-contract-btn"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                {filterStatus === 'all' ? 'Aucun contrat enregistré' : 'Aucun contrat avec ce filtre'}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {filterStatus === 'all' ? 'Créez votre premier contrat ci-dessus' : 'Essayez un autre filtre'}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
