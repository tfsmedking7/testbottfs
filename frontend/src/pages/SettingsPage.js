import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { Settings, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';

export default function SettingsPage({ children }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [academySettings, setAcademySettings] = useState({
    academy_name: '',
    address: '',
    city: '',
    country: 'Morocco',
    phone: '',
    email: '',
    currency: 'MAD',
    default_language: 'fr'
  });

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API_URL}/settings/academy`);
      setAcademySettings(response.data);
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAcademySettings = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/settings/academy`, academySettings);
      toast.success('Paramètres enregistrés avec succès');
      fetchSettings();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Une erreur est survenue');
    }
  };

  if (user?.role !== 'super_admin') {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold">Accès refusé</h2>
        <p className="text-muted-foreground mt-2">Vous n'avez pas les permissions nécessaires</p>
      </div>
    );
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;
  }

  // If children are passed, render them directly (for nested routes)
  if (children) {
    return <div className="space-y-6 animate-in fade-in">{children}</div>;
  }

  // Get current tab from URL
  const getCurrentTab = () => {
    const path = location.pathname;
    if (path.includes('/fields')) return 'fields';
    if (path.includes('/seasons')) return 'seasons';
    if (path.includes('/pricing')) return 'pricing';
    if (path.includes('/users')) return 'users';
    return 'academy';
  };

  const handleTabChange = (value) => {
    const routes = {
      academy: '/settings/academy',
      fields: '/settings/fields',
      seasons: '/settings/seasons',
      pricing: '/settings/pricing',
      users: '/settings/users'
    };
    navigate(routes[value] || '/settings/academy');
  };

  return (
    <div className="space-y-6 animate-in fade-in" data-testid="settings-page">
      <div>
        <h1 className="text-4xl font-black uppercase tracking-tight">{t('settings')}</h1>
        <p className="text-muted-foreground mt-2">Paramètres de l'académie</p>
      </div>

      <Tabs value={getCurrentTab()} onValueChange={handleTabChange} className="space-y-6">
        <TabsList>
          <TabsTrigger value="academy" data-testid="academy-tab">{t('academySettings')}</TabsTrigger>
          <TabsTrigger value="fields">{t('fieldsLocations')}</TabsTrigger>
          <TabsTrigger value="seasons">{t('seasons')}</TabsTrigger>
          <TabsTrigger value="pricing">{t('pricingFees')}</TabsTrigger>
          <TabsTrigger value="users">{t('usersManagement')}</TabsTrigger>
        </TabsList>

        <TabsContent value="academy">
          <Card data-testid="academy-settings-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                {t('academySettings')}
              </CardTitle>
              <CardDescription>Informations générales de l'académie</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveAcademySettings} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="academy_name">{t('academyName')} *</Label>
                  <Input
                    id="academy_name"
                    value={academySettings.academy_name}
                    onChange={(e) => setAcademySettings({...academySettings, academy_name: e.target.value})}
                    required
                    data-testid="academy-name-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">{t('address')} *</Label>
                  <Input
                    id="address"
                    value={academySettings.address}
                    onChange={(e) => setAcademySettings({...academySettings, address: e.target.value})}
                    required
                    data-testid="address-input"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city">{t('city')} *</Label>
                    <Input
                      id="city"
                      value={academySettings.city}
                      onChange={(e) => setAcademySettings({...academySettings, city: e.target.value})}
                      required
                      data-testid="city-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="country">{t('country')} *</Label>
                    <Input
                      id="country"
                      value={academySettings.country}
                      onChange={(e) => setAcademySettings({...academySettings, country: e.target.value})}
                      required
                      data-testid="country-input"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">{t('phone')} *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={academySettings.phone}
                      onChange={(e) => setAcademySettings({...academySettings, phone: e.target.value})}
                      required
                      data-testid="phone-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">{t('email')} *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={academySettings.email}
                      onChange={(e) => setAcademySettings({...academySettings, email: e.target.value})}
                      required
                      data-testid="email-input"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="currency">{t('currency')} *</Label>
                    <Input
                      id="currency"
                      value={academySettings.currency}
                      onChange={(e) => setAcademySettings({...academySettings, currency: e.target.value})}
                      required
                      data-testid="currency-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="default_language">Langue par défaut *</Label>
                    <Input
                      id="default_language"
                      value={academySettings.default_language}
                      onChange={(e) => setAcademySettings({...academySettings, default_language: e.target.value})}
                      required
                      data-testid="default-language-input"
                    />
                  </div>
                </div>
                <Button type="submit" data-testid="save-settings-btn">
                  <Save className="h-4 w-4 me-2" />
                  {t('save')}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="fields">
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Utilisez la navigation ci-dessus</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="seasons">
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Utilisez la navigation ci-dessus</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pricing">
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Utilisez la navigation ci-dessus</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users">
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Gestion des utilisateurs - En construction</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
