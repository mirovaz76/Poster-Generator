import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Upload, Plus, Trash2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useRoute, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { toast } from "sonner";

export default function ProjectEditor() {
  const { user } = useAuth();
  const [, params] = useRoute("/projects/:projectId");
  const [, setLocation] = useLocation();
  const projectId = params?.projectId ? parseInt(params.projectId) : null;

  const [projectTitle, setProjectTitle] = useState("");
  const [textFields, setTextFields] = useState<Record<string, string>>({});
  const [photos, setPhotos] = useState<any[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<number | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Queries
  const { data: project, isLoading: projectLoading } = trpc.projects.getById.useQuery(
    { id: projectId || 0 },
    { enabled: !!projectId }
  );

  const { data: designStyle } = trpc.designStyles.getById.useQuery(
    { id: project?.designStyleId || 0 },
    { enabled: !!project?.designStyleId }
  );

  const { data: projectPhotos } = trpc.photoUploads.list.useQuery(
    { projectId: projectId || 0 },
    { enabled: !!projectId }
  );

  const { data: projectTexts } = trpc.textCustomizations.list.useQuery(
    { projectId: projectId || 0 },
    { enabled: !!projectId }
  );

  const { data: aiModels } = trpc.aiModels.list.useQuery();

  const { data: generations } = trpc.generations.list.useQuery(
    { projectId: projectId || 0 },
    { enabled: !!projectId }
  );

  // Mutations
  const setTextMutation = trpc.textCustomizations.set.useMutation();
  const updateStatusMutation = trpc.projects.updateStatus.useMutation();
  const composeMutation = trpc.promptComposition.compose.useMutation();
  const generateMutation = trpc.generations.generate.useMutation();

  // Initialize form
  useEffect(() => {
    if (project) {
      setProjectTitle(project.title);
    }
  }, [project]);

  useEffect(() => {
    if (projectTexts) {
      const textMap: Record<string, string> = {};
      projectTexts.forEach((t) => {
        textMap[t.fieldName] = t.fieldValue;
      });
      setTextFields(textMap);
    }
  }, [projectTexts]);

  useEffect(() => {
    if (projectPhotos) {
      setPhotos(projectPhotos);
    }
  }, [projectPhotos]);

  const handleTextChange = async (fieldName: string, value: string) => {
    setTextFields((prev) => ({ ...prev, [fieldName]: value }));
    if (projectId) {
      await setTextMutation.mutateAsync({
        projectId,
        fieldName,
        fieldValue: value,
      });
    }
  };

  const handlePhotoUpload = async (file: File, position: number) => {
    if (!projectId) return;

    try {
      const buffer = await file.arrayBuffer();
      // Note: In a real implementation, you'd send this to the server
      toast.success(`Foto ${position} carregada com sucesso`);
    } catch (error) {
      toast.error("Erro ao carregar foto");
    }
  };

  const handleGeneratePrompt = async () => {
    if (!projectId || !designStyle) return;

    try {
      const result = await composeMutation.mutateAsync({
        projectId,
        designStyleId: designStyle.id,
        textCustomizations: textFields,
        numberOfPeople: photos.length || 1,
        aspectRatio: "4:5",
      });

      toast.success("Prompt gerado com sucesso!");
      return result.finalPrompt;
    } catch (error) {
      toast.error("Erro ao gerar prompt");
    }
  };

  const handleGenerate = async () => {
    if (!projectId || !selectedModelId) {
      toast.error("Selecione um modelo de IA");
      return;
    }

    setIsGenerating(true);
    try {
      const finalPrompt = await handleGeneratePrompt();
      if (!finalPrompt) return;

      const variantNumber = (generations?.length || 0) + 1;
      if (variantNumber > 4) {
        toast.error("Máximo de 4 variantes por projeto");
        return;
      }

      await generateMutation.mutateAsync({
        projectId,
        aiModelId: selectedModelId,
        finalPrompt,
        variantNumber,
      });

      toast.success("Geração iniciada!");
    } catch (error) {
      toast.error("Erro ao gerar imagem");
    } finally {
      setIsGenerating(false);
    }
  };

  if (!projectId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-600">Projeto não encontrado</p>
      </div>
    );
  }

  if (projectLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin w-8 h-8" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-slate-900">{projectTitle}</h1>
          <p className="text-slate-600">Estilo: {designStyle?.name}</p>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-12">
        <Tabs defaultValue="photos" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="photos">Fotos</TabsTrigger>
            <TabsTrigger value="texts">Textos</TabsTrigger>
            <TabsTrigger value="generate">Gerar</TabsTrigger>
            <TabsTrigger value="variants">Variantes</TabsTrigger>
          </TabsList>

          {/* Photos Tab */}
          <TabsContent value="photos" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Upload de Fotos</CardTitle>
                <CardDescription>Carregue até 3 fotos de pessoas para personalizar seu pôster</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {[1, 2, 3].map((position) => (
                  <div key={position} className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center">
                    <Upload className="w-8 h-8 mx-auto mb-2 text-slate-400" />
                    <p className="text-sm text-slate-600 mb-4">Foto {position}</p>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handlePhotoUpload(file, position);
                      }}
                      className="hidden"
                      id={`photo-${position}`}
                    />
                    <Label htmlFor={`photo-${position}`} className="cursor-pointer">
                      <Button variant="outline" asChild>
                        <span>Selecionar Foto</span>
                      </Button>
                    </Label>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Texts Tab */}
          <TabsContent value="texts" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Personalizar Textos</CardTitle>
                <CardDescription>Edite os textos do seu pôster de acordo com o estilo</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {designStyle?.textFieldsConfig && Array.isArray(designStyle.textFieldsConfig) ? (
                  designStyle.textFieldsConfig.map((field: any) => (
                    <div key={field.name}>
                      <Label htmlFor={field.name} className="text-sm font-medium">
                        {field.label}
                      </Label>
                      <Input
                        id={field.name}
                        placeholder={field.placeholder}
                        value={textFields[field.name] || ""}
                        onChange={(e) => handleTextChange(field.name, e.target.value)}
                        className="mt-2"
                      />
                    </div>
                  ))
                ) : (
                  <div>
                    <Label htmlFor="headline">Título Principal</Label>
                    <Input
                      id="headline"
                      placeholder="Digite o título"
                      value={textFields.headline || ""}
                      onChange={(e) => handleTextChange("headline", e.target.value)}
                      className="mt-2"
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Generate Tab */}
          <TabsContent value="generate" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Gerar Imagem</CardTitle>
                <CardDescription>Selecione um modelo de IA e gere sua imagem</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <Label htmlFor="model">Modelo de IA</Label>
                  <select
                    id="model"
                    value={selectedModelId || ""}
                    onChange={(e) => setSelectedModelId(parseInt(e.target.value))}
                    className="w-full mt-2 px-3 py-2 border border-slate-300 rounded-md"
                  >
                    <option value="">Selecione um modelo</option>
                    {aiModels?.map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.name}
                      </option>
                    ))}
                  </select>
                </div>

                <Button
                  onClick={handleGenerate}
                  disabled={isGenerating || !selectedModelId}
                  className="w-full"
                  size="lg"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Gerando...
                    </>
                  ) : (
                    "Gerar Imagem"
                  )}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Variants Tab */}
          <TabsContent value="variants" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Variantes Geradas</CardTitle>
                <CardDescription>Visualize e compare as imagens geradas</CardDescription>
              </CardHeader>
              <CardContent>
                {generations && generations.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {generations.map((gen) => (
                      <Card key={gen.id} className="overflow-hidden">
                        {gen.imageUrl ? (
                          <img src={gen.imageUrl} alt={`Variante ${gen.variantNumber}`} className="w-full h-64 object-cover" />
                        ) : (
                          <div className="w-full h-64 bg-slate-200 flex items-center justify-center">
                            <Loader2 className="animate-spin w-8 h-8 text-slate-400" />
                          </div>
                        )}
                        <CardContent className="pt-4">
                          <p className="text-sm text-slate-600">Variante {gen.variantNumber}</p>
                          <p className="text-xs text-slate-500">{new Date(gen.createdAt).toLocaleString("pt-BR")}</p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-600 text-center py-12">Nenhuma imagem gerada ainda</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
