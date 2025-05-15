'use client';

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plug, Key, Copy, RefreshCw, PlusCircle, Trash2, Loader2, Share2, Settings2, Briefcase, Edit3, CheckCircle, XCircle, Wand2, PlayCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { SalesforceConfigModal, type SalesforceConfigData } from "@/components/admin/salesforce-config-modal";

interface ApiKey {
  id: string;
  keyPrefix: string;
  name: string;
  createdAt: string;
  lastUsedAt?: string | null;
  scopes: string[];
  isActive: boolean;
}

interface SalesforceConfigDto {
    id?: string;
    clientId: string;
    clientSecret: string;
    instanceUrl: string;
    isEnabled: boolean;
    lastValidatedAt?: string; 
}

// --- Mock API Key Data Store ---
let mockApiKeysStore: ApiKey[] = [
  { id: 'key_1_mock', keyPrefix: 'sk_test_1a2b3c', name: 'Primary Integration Mock', createdAt: new Date().toISOString(), lastUsedAt: new Date().toISOString(), scopes: ['read:bill', 'read:payment'], isActive: true },
  { id: 'key_2_mock', keyPrefix: 'sk_test_4d5e6f', name: 'Reporting Tool Mock', createdAt: new Date(Date.now() - 86400000 * 5).toISOString(), lastUsedAt: null, scopes: ['read:all'], isActive: true },
  { id: 'key_3_mock', keyPrefix: 'sk_test_7g8h9i', name: 'Old System Mock (Disabled)', createdAt: new Date(Date.now() - 86400000 * 30).toISOString(), lastUsedAt: new Date(Date.now() - 86400000 * 10).toISOString(), scopes: ['read:bill'], isActive: false },
];
// --- End Mock API Key Data Store ---

const fetchApiKeys = async (): Promise<ApiKey[]> => {
  // MOCK: In a real app, this would be an API call
  await new Promise(resolve => setTimeout(resolve, 500));
  console.log("Mock fetching API keys from store");
  return [...mockApiKeysStore]; // Return a copy
};

const createApiKey = async (name: string, scopes: string[]): Promise<{ apiKey: ApiKey, fullKey: string }> => {
  // MOCK: Simulate backend creating a key
  await new Promise(resolve => setTimeout(resolve, 1000));
  console.log("Mock creating API key in store:", name);
  const randomPart = Math.random().toString(36).substring(2, 10);
  const fullKey = `sk_live_${randomPart}${Date.now().toString(36).slice(-4)}`;
  const newApiKey: ApiKey = { 
    id: `key_mock_${Date.now()}`, 
    keyPrefix: `${fullKey.substring(0, 8)}...${fullKey.slice(-4)}`, // Store prefix
    name, 
    createdAt: new Date().toISOString(), 
    scopes, 
    isActive: true 
  };
  mockApiKeysStore.push(newApiKey);
  return { apiKey: newApiKey, fullKey };
};

const deleteApiKey = async (keyId: string): Promise<void> => {
  // MOCK: Simulate backend deleting a key
  await new Promise(resolve => setTimeout(resolve, 500));
  console.log("Mock deleting API key from store:", keyId);
  mockApiKeysStore = mockApiKeysStore.filter(key => key.id !== keyId);
};


const fetchSalesforceConfig = async (): Promise<SalesforceConfigDto | null> => {
    try {
        const { data } = await api.get<SalesforceConfigDto>('/integrations/salesforce/config');
        return data;
    } catch (error: any) {
        if (error.response && error.response.status === 404) {
            return null; 
        }
        console.error("Error fetching Salesforce config:", error);
        throw error;
    }
};

const saveSalesforceConfigApi = async (configData: SalesforceConfigData): Promise<SalesforceConfigDto> => {
    const payload: SalesforceConfigDto = {
        ...configData,
        isEnabled: configData.isEnabled === undefined ? false : configData.isEnabled, 
    };
    const { data } = await api.post<SalesforceConfigDto>('/integrations/salesforce/config', payload);
    return data;
};

const testSalesforceConnectionApi = async (configData?: SalesforceConfigData): Promise<{success: boolean, message: string}> => {
    const payload = configData ? {
        ...configData,
        isEnabled: configData.isEnabled === undefined ? false : configData.isEnabled,
    } : undefined;
    try {
        const response = await api.post('/integrations/salesforce/test-connection', payload);
        return { success: true, message: response.data || "Connection successful." };
    } catch (error: any) {
        return { success: false, message: error.response?.data?.message || "Connection test failed." };
    }
};

const triggerSalesforceSyncApi = async (): Promise<{message: string}> => {
    const { data } = await api.post('/integrations/salesforce/sync');
    return data;
};


const initialEnterpriseConnectors = [
    { id: 'sap', name: 'SAP S/4HANA', description: 'Integrate with SAP for financial accounting.', icon: Briefcase, status: 'Not Connected' as 'Not Connected' | 'Connected' | 'Error' },
    { id: 'quickbooks', name: 'QuickBooks Online', description: 'Sync billing data with QuickBooks.', icon: Briefcase, status: 'Not Connected' as 'Not Connected' | 'Connected' | 'Error'},
    { id: 'salesforce', name: 'Salesforce CRM', description: 'Link resident data with Salesforce.', icon: Briefcase, status: 'Not Connected' as 'Not Connected' | 'Connected' | 'Error' },
];

const customApiIntegrations = [
    { id: 'custom_1', name: 'Legacy Billing System', endpoint: 'https://legacy.example.com/api/sync', status: 'Active' },
    { id: 'custom_2', name: 'External Notification Service', endpoint: 'https://notify.example.com/v1/send', status: 'Inactive' },
];


export default function ApiIntegrationPage() {
  const queryClient = useQueryClient();
  const [newKeyName, setNewKeyName] = useState("");
  const [generatedFullKey, setGeneratedFullKey] = useState<string | null>(null);
  const [isSalesforceModalOpen, setIsSalesforceModalOpen] = useState(false);
  const [isTestingSFConnection, setIsTestingSFConnection] = useState(false);

  const { data: apiKeys = [], isLoading: isLoadingApiKeys, error: apiKeysError } = useQuery<ApiKey[]>({
    queryKey: ['apiKeys'],
    queryFn: fetchApiKeys,
  });

  const { data: salesforceConfig, isLoading: isLoadingSalesforceConfig, refetch: refetchSalesforceConfig } = useQuery<SalesforceConfigDto | null>({
    queryKey: ['salesforceConfig'],
    queryFn: fetchSalesforceConfig,
  });

  const enterpriseConnectors = initialEnterpriseConnectors.map(connector => {
    if (connector.id === 'salesforce') {
      return {
        ...connector,
        status: salesforceConfig && salesforceConfig.isEnabled ? 'Connected' : 'Not Connected',
      };
    }
    return connector;
  });


  const createApiKeyMutation = useMutation({
    mutationFn: (vars: {name: string, scopes: string[]}) => createApiKey(vars.name, vars.scopes),
    onSuccess: (data) => {
      toast({ title: "API Key Created", description: "Your new API key has been generated. Make sure to copy it now as you won't be able to see it again." });
      setGeneratedFullKey(data.fullKey);
      queryClient.invalidateQueries({ queryKey: ['apiKeys'] });
      setNewKeyName("");
    },
    onError: (error: any) => {
      toast({ title: "Error Creating API Key", description: error.message || "Could not create API key.", variant: "destructive" });
    },
  });

  const deleteApiKeyMutation = useMutation({
    mutationFn: deleteApiKey,
    onSuccess: () => {
      toast({ title: "API Key Deleted" });
      queryClient.invalidateQueries({ queryKey: ['apiKeys'] });
    },
    onError: (error: any) => {
      toast({ title: "Error Deleting API Key", description: error.message || "Could not delete API key.", variant: "destructive" });
    },
  });

  const saveSalesforceConfigMutation = useMutation({
    mutationFn: saveSalesforceConfigApi,
    onSuccess: (data) => {
        toast({ title: "Salesforce Configuration Saved" });
        queryClient.setQueryData(['salesforceConfig'], data); 
        setIsSalesforceModalOpen(false);
    },
    onError: (error: any) => {
        toast({ title: "Error Saving Salesforce Config", description: error.response?.data?.message || error.message, variant: "destructive" });
    }
  });

  const triggerSalesforceSyncMutation = useMutation({
    mutationFn: triggerSalesforceSyncApi,
    onSuccess: (data) => {
      toast({ title: "Salesforce Sync Started", description: data.message || "Synchronization process initiated." });
    },
    onError: (error: any) => {
      toast({ title: "Salesforce Sync Failed", description: error.response?.data?.message || error.message || "Could not start synchronization.", variant: "destructive" });
    }
  });

  const handleCreateKey = () => {
    if (!newKeyName.trim()) {
      toast({ title: "Name Required", description: "Please provide a name for the API key.", variant: "destructive" });
      return;
    }
    // Default scopes for now, can be extended with UI later
    createApiKeyMutation.mutate({ name: newKeyName, scopes: ["read:all", "write:all"] });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast({ title: "Copied to Clipboard!" });
    }).catch(err => {
      toast({ title: "Copy Failed", description: "Could not copy text.", variant: "destructive" });
    });
  };

  const handleConnectEnterprise = (connectorId: string) => {
    if (connectorId === 'salesforce') {
      setIsSalesforceModalOpen(true);
    } else {
      toast({ title: `Connect ${connectorId}`, description: `Configuration for ${connectorId} is not yet implemented.` });
    }
  };

  const handleSaveSalesforceConfig = (data: SalesforceConfigData) => {
    saveSalesforceConfigMutation.mutate(data);
  };

  const handleTestSFConnection = async () => {
    setIsTestingSFConnection(true);
    const result = await testSalesforceConnectionApi(salesforceConfig ? {
        clientId: salesforceConfig.clientId,
        clientSecret: salesforceConfig.clientSecret, 
        instanceUrl: salesforceConfig.instanceUrl,
        isEnabled: salesforceConfig.isEnabled,
    } : undefined);
    setIsTestingSFConnection(false);
    toast({
        title: "Salesforce Connection Test",
        description: result.message,
        variant: result.success ? "default" : "destructive"
    });
    if (result.success) {
        refetchSalesforceConfig(); 
    }
  };

  const handleSyncSalesforceData = () => {
    if (salesforceConfig && salesforceConfig.isEnabled) {
      triggerSalesforceSyncMutation.mutate();
    } else {
      toast({ title: "Salesforce Not Connected", description: "Please configure and enable Salesforce integration first.", variant: "destructive"});
    }
  };


  const handleAddCustomApi = () => {
    toast({ title: "Add Custom API", description: "Functionality to add custom API integrations is not yet implemented." });
  };

  const isLoading = isLoadingApiKeys || isLoadingSalesforceConfig;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold flex items-center gap-2"><Plug /> API Integration</h1>
        <Card>
          <CardHeader><CardTitle>Loading API Integration Data...</CardTitle></CardHeader>
          <CardContent><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></CardContent>
        </Card>
      </div>
    );
  }

  if (apiKeysError) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold flex items-center gap-2"><Plug /> API Integration</h1>
        <Card className="border-destructive">
          <CardHeader><CardTitle className="text-destructive">Error Loading API Keys</CardTitle></CardHeader>
          <CardContent><p>{(apiKeysError as Error).message}</p></CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold flex items-center gap-2"><Plug /> API Integration</h1>
      <p className="text-muted-foreground">
        Manage API keys, connect to enterprise applications, and configure custom API integrations.
      </p>

      {generatedFullKey && (
        <Card className="border-green-500 bg-green-500/10">
          <CardHeader>
            <CardTitle className="text-green-700">New API Key Generated</CardTitle>
            <CardDescription>
              Please copy your new API key. You will not be able to see it again.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center gap-2 p-2 border rounded-md bg-background font-mono text-sm">
              <span className="flex-1 truncate">{generatedFullKey}</span>
              <Button variant="ghost" size="icon" onClick={() => copyToClipboard(generatedFullKey)}>
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <Button onClick={() => setGeneratedFullKey(null)}>Close</Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Key /> API Keys</CardTitle>
          <CardDescription>Generate and manage API keys for programmatic access to MeterMaestro data.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-2 items-end p-4 border rounded-lg bg-muted/50">
              <div className="flex-grow">
                <label htmlFor="new-key-name" className="text-sm font-medium">New Key Name</label>
                <Input
                  id="new-key-name"
                  placeholder="e.g., Accounting System Integration"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  className="mt-1"
                />
              </div>
              <Button onClick={handleCreateKey} disabled={createApiKeyMutation.isPending} className="w-full sm:w-auto">
                {createApiKeyMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlusCircle className="mr-2 h-4 w-4" />}
                Generate Key
              </Button>
            </div>

          {apiKeys.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No API keys have been generated yet.</p>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Key Prefix</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Last Used</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {apiKeys.map((key) => (
                    <TableRow key={key.id}>
                      <TableCell className="font-medium">{key.name}</TableCell>
                      <TableCell className="font-mono text-xs">{key.keyPrefix}</TableCell>
                      <TableCell>{new Date(key.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell>{key.lastUsedAt ? new Date(key.lastUsedAt).toLocaleDateString() : 'Never'}</TableCell>
                      <TableCell>
                        <Badge variant={key.isActive ? "success" : "outline"}>
                          {key.isActive ? "Active" : "Disabled"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10" disabled={deleteApiKeyMutation.isPending && deleteApiKeyMutation.variables === key.id}>
                                    {deleteApiKeyMutation.isPending && deleteApiKeyMutation.variables === key.id ? <Loader2 className="h-4 w-4 animate-spin"/> : <Trash2 className="h-4 w-4" />}
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Delete API Key?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Are you sure you want to delete the API key "{key.name}"? This action cannot be undone and will revoke its access.
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    onClick={() => deleteApiKeyMutation.mutate(key.id)}
                                >
                                    Delete Key
                                </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
            <CardTitle className="flex items-center gap-2"><Share2 /> Enterprise Connectors</CardTitle>
            <CardDescription>Connect MeterMaestro with common enterprise applications.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {enterpriseConnectors.map(connector => (
                <Card key={connector.id} className="flex flex-col">
                    <CardHeader className="flex flex-row items-center gap-3 pb-3">
                         <connector.icon className="h-8 w-8 text-primary" />
                         <CardTitle className="text-lg">{connector.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="flex-grow">
                        <p className="text-sm text-muted-foreground mb-2">{connector.description}</p>
                         <Badge variant={connector.status === 'Connected' ? 'success' : 'outline'}>{connector.status}</Badge>
                         {connector.id === 'salesforce' && salesforceConfig && salesforceConfig.lastValidatedAt && (
                             <p className="text-xs text-muted-foreground mt-1">
                                Last validated: {new Date(salesforceConfig.lastValidatedAt).toLocaleString()}
                             </p>
                         )}
                    </CardContent>
                    <CardFooter className="pt-0 flex flex-col gap-2 items-stretch">
                         <Button className="w-full" variant="outline" onClick={() => handleConnectEnterprise(connector.id)}>
                           {connector.status === 'Connected' ? <><Edit3 className="mr-2"/>Configure</> : <><Plug className="mr-2"/>Connect</>}
                         </Button>
                          {connector.id === 'salesforce' && salesforceConfig && (
                            <>
                                <Button
                                    className="w-full"
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleTestSFConnection}
                                    disabled={isTestingSFConnection}
                                >
                                    {isTestingSFConnection ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                                    Test Connection
                                </Button>
                                <Button
                                    className="w-full"
                                    variant="secondary"
                                    size="sm"
                                    onClick={handleSyncSalesforceData}
                                    disabled={triggerSalesforceSyncMutation.isPending || !salesforceConfig.isEnabled}
                                >
                                    {triggerSalesforceSyncMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlayCircle className="mr-2 h-4 w-4" />}
                                    Sync Data
                                </Button>
                            </>
                            )}
                    </CardFooter>
                </Card>
            ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
            <CardTitle className="flex items-center gap-2"><Settings2 /> Custom API Integrations</CardTitle>
            <CardDescription>Configure integrations with your own or third-party APIs. (Mocked)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            <Button onClick={handleAddCustomApi} variant="outline">
                <PlusCircle className="mr-2 h-4 w-4" /> Add Custom Integration
            </Button>
            {customApiIntegrations.length > 0 ? (
                 <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Endpoint URL</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {customApiIntegrations.map(integration => (
                                <TableRow key={integration.id}>
                                    <TableCell className="font-medium">{integration.name}</TableCell>
                                    <TableCell className="font-mono text-xs truncate max-w-xs">{integration.endpoint}</TableCell>
                                    <TableCell>
                                        <Badge variant={integration.status === 'Active' ? "success" : "outline"}>{integration.status}</Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="icon" onClick={() => toast({ title: `Configure ${integration.name}`, description: 'Configuration not implemented.'})}>
                                            <Edit3 className="h-4 w-4" />
                                        </Button>
                                         <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10" onClick={() => toast({ title: `Delete ${integration.name}`, description: 'Deletion not implemented.'})}>
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                 </div>
            ) : (
                <p className="text-muted-foreground text-center py-4">No custom API integrations configured yet.</p>
            )}
        </CardContent>
      </Card>

       <Card>
        <CardHeader>
          <CardTitle>API Documentation</CardTitle>
          <CardDescription>
            Detailed information on how to use the MeterMaestro API.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            API documentation is not yet available. Please check back later or contact support for more information on available endpoints and authentication.
          </p>
        </CardContent>
      </Card>

      <SalesforceConfigModal
        isOpen={isSalesforceModalOpen}
        onOpenChange={setIsSalesforceModalOpen}
        initialConfig={salesforceConfig ? {
            clientId: salesforceConfig.clientId,
            clientSecret: salesforceConfig.clientSecret, 
            instanceUrl: salesforceConfig.instanceUrl,
            isEnabled: salesforceConfig.isEnabled,
        } : null}
        onSave={handleSaveSalesforceConfig}
        onTestConnection={async (testData) => {
            setIsTestingSFConnection(true);
            const result = await testSalesforceConnectionApi(testData);
            setIsTestingSFConnection(false);
            toast({
                title: "Salesforce Connection Test",
                description: result.message,
                variant: result.success ? "default" : "destructive"
            });
            if (result.success) {
                 refetchSalesforceConfig();
            }
            return result.success;
        }}
        isTestingConnection={isTestingSFConnection}
      />
    </div>
  );
}
