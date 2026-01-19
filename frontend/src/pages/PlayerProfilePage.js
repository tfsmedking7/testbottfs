import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, User, FileText, FileSignature, History, Download, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import PlayerDocuments from '@/components/PlayerDocuments';
import { toast } from 'sonner';

export default function PlayerProfilePage() {
  const { playerId } = useParams();
  const navigate = useNavigate();
  const [player, setPlayer] = useState(null);
  const [loading, setLoading] = useState(true);

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => {
    if (playerId) {
      fetchPlayer();
    }
  }, [playerId]);

  const fetchPlayer = async () => {
    try {
      const response = await axios.get(`${API_URL}/players/${playerId}`);
      setPlayer(response.data);
    } catch (error) {
      console.error('Failed to fetch player:', error);
      toast.error('Erreur lors du chargement du joueur');
    } finally {
      setLoading(false);
    }
  };

  const downloadPlayerCard = async () => {
    try {
      const response = await axios.get(
        `${API_URL}/players/${playerId}/card/pdf`,
        { responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `carte_joueur_${player.first_name}_${player.last_name}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Carte joueur téléchargée');
    } catch (error) {
      toast.error('Erreur lors de la génération de la carte');
    }
  };

  const printPlayerCard = () => {
    window.print();
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;
  }

  if (!player) {
    return <div className="text-center py-12"><p className="text-muted-foreground">Joueur non trouvé</p></div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in" data-testid="player-profile">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => navigate('/players')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-4xl font-black uppercase">
              {player.first_name} {player.last_name}
            </h1>
            <p className="text-muted-foreground mt-1">
              {player.team_name || 'Sans équipe'} • {player.position || 'Position non définie'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={printPlayerCard}>
            <Printer className="h-4 w-4 me-2" />
            Imprimer Carte
          </Button>
          <Button onClick={downloadPlayerCard}>
            <Download className="h-4 w-4 me-2" />
            Télécharger Carte PDF
          </Button>
        </div>
      </div>

      {/* Player Card Preview */}
      <Card className="bg-gradient-to-br from-green-50 to-white border-primary/20">
        <CardContent className="p-6">
          <div className="grid md:grid-cols-3 gap-6">
            <div className="flex items-center gap-4">
              <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="h-12 w-12 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">N° Maillot</p>
                <p className="text-3xl font-bold">{player.jersey_number || '-'}</p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Statut:</span>
                <Badge variant={player.status === 'active' ? 'default' : 'secondary'} className="capitalize">
                  {player.status}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Date de naissance:</span>
                <span className="text-sm font-medium">{new Date(player.birth_date).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Lieu de naissance:</span>
                <span className="text-sm font-medium">{player.birth_place}</span>
              </div>
            </div>
            <div className="space-y-2">
              <div>
                <p className="text-sm text-muted-foreground">Parent/Tuteur:</p>
                <p className="text-sm font-medium">{player.parent_name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Téléphone/WhatsApp:</p>
                <p className="text-sm font-medium">{player.parent_phone}</p>
              </div>
              {player.parent_email && (
                <div>
                  <p className="text-sm text-muted-foreground">Email:</p>
                  <p className="text-sm font-medium">{player.parent_email}</p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="info" className="space-y-4">
        <TabsList>
          <TabsTrigger value="info" className="flex items-center gap-2">
            <User className="h-4 w-4" />
            Informations
          </TabsTrigger>
          <TabsTrigger value="documents" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Documents
          </TabsTrigger>
          <TabsTrigger value="contracts" className="flex items-center gap-2">
            <FileSignature className="h-4 w-4" />
            Contrats
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">
            <History className="h-4 w-4" />
            Historique
          </TabsTrigger>
        </TabsList>

        <TabsContent value="info">
          <Card>
            <CardContent className="p-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Informations Personnelles</h3>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between py-2 border-b">
                      <span className="text-muted-foreground">Nom complet:</span>
                      <span className="font-medium">{player.first_name} {player.last_name}</span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b">
                      <span className="text-muted-foreground">Date de naissance:</span>
                      <span className="font-medium">{new Date(player.birth_date).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b">
                      <span className="text-muted-foreground">Lieu de naissance:</span>
                      <span className="font-medium">{player.birth_place}</span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b">
                      <span className="text-muted-foreground">Nationalité:</span>
                      <span className="font-medium">{player.nationality}</span>
                    </div>
                    {player.address && (
                      <div className="flex items-center justify-between py-2 border-b">
                        <span className="text-muted-foreground">Adresse:</span>
                        <span className="font-medium">{player.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Informations Sportives</h3>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between py-2 border-b">
                      <span className="text-muted-foreground">Équipe:</span>
                      <span className="font-medium">{player.team_name || 'Non assigné'}</span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b">
                      <span className="text-muted-foreground">Position:</span>
                      <span className="font-medium">{player.position || 'Non définie'}</span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b">
                      <span className="text-muted-foreground">N° Maillot:</span>
                      <span className="font-medium">{player.jersey_number || 'Non assigné'}</span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b">
                      <span className="text-muted-foreground">Statut:</span>
                      <Badge variant={player.status === 'active' ? 'default' : 'secondary'} className="capitalize">
                        {player.status}
                      </Badge>
                    </div>
                    {player.medical_info && (
                      <div className="py-2 border-b">
                        <span className="text-muted-foreground">Infos médicales:</span>
                        <p className="text-sm mt-1">{player.medical_info}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documents">
          <PlayerDocuments 
            playerId={playerId} 
            playerName={`${player.first_name} ${player.last_name}`} 
          />
        </TabsContent>

        <TabsContent value="contracts">
          <Card>
            <CardContent className="py-12 text-center">
              <FileSignature className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Contrats du joueur - En construction</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardContent className="py-12 text-center">
              <History className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Historique du joueur - En construction</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
