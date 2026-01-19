import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { useDropzone } from 'react-dropzone';
import { Download, Upload, X, FileText, Image as ImageIcon, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';

const DOCUMENT_TYPES = {
  j6: "Document J6 (العصبة / Ligue)",
  photos: "4 Photos (4 photo solaire)",
  school_certificate: "School certificate (شهادة مدرسية)",
  club_commitment: "Club commitment (التزام نادي)",
  birth_certificate: "Birth certificate (عقد الازدياد)"
};

export default function PlayerDocuments({ playerId, playerName }) {
  const [documents, setDocuments] = useState([]);
  const [documentTypes, setDocumentTypes] = useState({});
  const [completion, setCompletion] = useState(0);
  const [missingDocs, setMissingDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedDocType, setSelectedDocType] = useState('');
  const [notes, setNotes] = useState('');
  const [uploadingFile, setUploadingFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => {
    fetchDocuments();
  }, [playerId]);

  const fetchDocuments = async () => {
    try {
      const response = await axios.get(`${API_URL}/players/${playerId}/documents`);
      setDocuments(response.data.documents);
      setCompletion(response.data.completion_percentage);
      setMissingDocs(response.data.missing_documents);
      setDocumentTypes(response.data.required_document_types);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
      toast.error('Erreur lors du chargement des documents');
    } finally {
      setLoading(false);
    }
  };

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      setUploadingFile(acceptedFiles[0]);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png']
    },
    maxSize: 10 * 1024 * 1024, // 10MB
    multiple: false
  });

  const handleUpload = async () => {
    if (!uploadingFile || !selectedDocType) {
      toast.error('Veuillez sélectionner un type de document et un fichier');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', uploadingFile);
    formData.append('document_type', selectedDocType);
    if (notes) formData.append('notes', notes);

    try {
      await axios.post(
        `${API_URL}/players/${playerId}/documents/upload`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' }
        }
      );
      toast.success('Document téléchargé avec succès');
      setUploadDialogOpen(false);
      resetUploadForm();
      fetchDocuments();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erreur lors du téléchargement');
    } finally {
      setUploading(false);
    }
  };

  const resetUploadForm = () => {
    setUploadingFile(null);
    setSelectedDocType('');
    setNotes('');
  };

  const handleDelete = async (documentId) => {
    if (!window.confirm('Voulez-vous vraiment supprimer ce document ?')) return;

    try {
      await axios.delete(`${API_URL}/players/${playerId}/documents/${documentId}`);
      toast.success('Document supprimé avec succès');
      fetchDocuments();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const downloadDocument = async (documentId, fileName) => {
    try {
      const response = await axios.get(
        `${API_URL}/players/${playerId}/documents/${documentId}/download`,
        { responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Document téléchargé');
    } catch (error) {
      toast.error('Erreur lors du téléchargement');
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
      link.setAttribute('download', `player_card_${playerName}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Carte joueur téléchargée');
    } catch (error) {
      toast.error('Erreur lors de la génération de la carte');
    }
  };

  const getDocumentIcon = (fileName) => {
    const ext = fileName.split('.').pop().toLowerCase();
    if (['jpg', 'jpeg', 'png'].includes(ext)) {
      return <ImageIcon className="h-8 w-8 text-blue-500" />;
    }
    return <FileText className="h-8 w-8 text-red-500" />;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6" data-testid="player-documents">
      {/* Header with Stats */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Documents - {playerName}</h2>
          <p className="text-muted-foreground mt-1">
            {documents.length} document(s) • {completion.toFixed(0)}% complet
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={downloadPlayerCard} variant="outline" data-testid="download-player-card-btn">
            <Download className="h-4 w-4 me-2" />
            Carte Joueur
          </Button>
          <Button onClick={() => setUploadDialogOpen(true)} data-testid="upload-document-btn">
            <Upload className="h-4 w-4 me-2" />
            Télécharger Document
          </Button>
        </div>
      </div>

      {/* Completion Progress */}
      <Card>
        <CardHeader>
          <CardTitle>Statut des Documents</CardTitle>
          <CardDescription>{completion === 100 ? 'Tous les documents requis sont téléchargés' : `${missingDocs.length} document(s) manquant(s)`}</CardDescription>
        </CardHeader>
        <CardContent>
          <Progress value={completion} className="h-3 mb-4" />
          <div className="grid gap-3">
            {Object.entries(DOCUMENT_TYPES).map(([key, name]) => {
              const hasDoc = !missingDocs.includes(key);
              return (
                <div key={key} className="flex items-center justify-between p-3 rounded-md border">
                  <div className="flex items-center gap-3">
                    {hasDoc ? (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-600" />
                    )}
                    <span className="text-sm font-medium">{name}</span>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-1 rounded ${hasDoc ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {hasDoc ? 'Complet' : 'Manquant'}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Documents List */}
      {documents.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Documents Téléchargés</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {documents.map((doc) => (
                <Card key={doc.id} className="overflow-hidden">
                  <CardContent className="p-4">
                    <div className="flex flex-col gap-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          {getDocumentIcon(doc.file_name)}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{DOCUMENT_TYPES[doc.document_type]}</p>
                            <p className="text-xs text-muted-foreground truncate">{doc.file_name}</p>
                          </div>
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <p>Taille: {(doc.file_size / 1024).toFixed(1)} KB</p>
                        <p>Téléchargé: {new Date(doc.uploaded_at).toLocaleDateString()}</p>
                      </div>
                      {doc.notes && (
                        <p className="text-xs text-muted-foreground italic">{doc.notes}</p>
                      )}
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => downloadDocument(doc.id, doc.file_name)}
                          className="flex-1"
                        >
                          <Download className="h-3 w-3 me-1" />
                          Télécharger
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(doc.id)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upload Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={(open) => { setUploadDialogOpen(open); if (!open) resetUploadForm(); }}>
        <DialogContent className="max-w-lg" data-testid="upload-dialog">
          <DialogHeader>
            <DialogTitle>Télécharger un Document</DialogTitle>
            <DialogDescription>Formats acceptés: PDF, JPG, PNG (Max 10MB)</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="document_type">Type de Document *</Label>
              <Select value={selectedDocType} onValueChange={setSelectedDocType}>
                <SelectTrigger data-testid="document-type-select">
                  <SelectValue placeholder="Sélectionner un type" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(DOCUMENT_TYPES).map(([key, name]) => (
                    <SelectItem key={key} value={key}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Fichier *</Label>
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                  isDragActive ? 'border-primary bg-primary/10' : 'border-gray-300 hover:border-primary'
                }`}
              >
                <input {...getInputProps()} />
                {uploadingFile ? (
                  <div className="flex items-center justify-center gap-2">
                    {getDocumentIcon(uploadingFile.name)}
                    <div>
                      <p className="text-sm font-medium">{uploadingFile.name}</p>
                      <p className="text-xs text-muted-foreground">{(uploadingFile.size / 1024).toFixed(1)} KB</p>
                    </div>
                  </div>
                ) : (
                  <div>
                    <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">
                      {isDragActive ? 'Déposez le fichier ici...' : 'Glissez un fichier ici ou cliquez pour sélectionner'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (optionnel)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ajouter des notes..."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { setUploadDialogOpen(false); resetUploadForm(); }}>Annuler</Button>
            <Button onClick={handleUpload} disabled={uploading || !uploadingFile || !selectedDocType} data-testid="confirm-upload-btn">
              {uploading ? (
                <><Loader2 className="h-4 w-4 me-2 animate-spin" />Téléchargement...</>
              ) : (
                <><Upload className="h-4 w-4 me-2" />Télécharger</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
