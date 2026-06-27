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
  const [generatedVariants, setGeneratedVariants] = useState<Array<{ label: string; prompt: string; explanation: string }> | null>(null);
  const [isComposing, setIsComposing] = useState(false);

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

  const { data: generations, refetch: refetchGenerations } = trpc.generations.list.useQuery(
    { projectId: projectId || 0 },
    { enabled: !!projectId }
  );

  const { data: approvedGen, refetch: refetchApproved } = trpc.approvedGenerations.getByProject.useQuery(
    { projectId: projectId || 0 },
    { enabled: !!projectId }
  );

  const metadata = approvedGen?.exportedFormats as {
    title?: string;
    caption?: string;
    tags?: string[];
    altText?: string;
  } | null;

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

    setIsComposing(true);
    try {
      const result = await composeMutation.mutateAsync({
        projectId,
        designStyleId: designStyle.id,
        textCustomizations: textFields,
        numberOfPeople: photos.length || 1,
        aspectRatio: "4:5",
      });

      toast.success("Prompts compostos com sucesso!");
      setGeneratedVariants(result.variants);
      return result.finalPrompt;
    } catch (error) {
      console.error(error);
      toast.error("Erro ao gerar prompts");
    } finally {
      setIsComposing(false);
    }
  };

  const handleGenerateVariant = async (promptText: string, variantIndex: number) => {
    if (!projectId || !selectedModelId) {
      toast.error("Selecione um modelo de IA");
      return;
    }

    setIsGenerating(true);
    try {
      await generateMutation.mutateAsync({
        projectId,
        aiModelId: selectedModelId,
        finalPrompt: promptText,
        variantNumber: variantIndex + 1,
      });

      toast.success("Geração da variante iniciada!");
      refetchGenerations();
    } catch (error) {
      console.error(error);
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
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="photos">Fotos</TabsTrigger>
            <TabsTrigger value="texts">Textos</TabsTrigger>
            <TabsTrigger value="generate">Gerar</TabsTrigger>
            <TabsTrigger value="variants">Variantes</TabsTrigger>
            <TabsTrigger value="publish" disabled={!approvedGen} className={!approvedGen ? "opacity-50 cursor-not-allowed" : ""}>
              Publicação
            </TabsTrigger>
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
                <CardTitle>Composição de Prompts e IA</CardTitle>
                <CardDescription>Configure o modelo de geração e estruture as variantes visuais</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <Label htmlFor="model" className="text-sm font-semibold">Modelo de IA de Imagem</Label>
                  <select
                    id="model"
                    value={selectedModelId || ""}
                    onChange={(e) => setSelectedModelId(parseInt(e.target.value))}
                    className="w-full mt-2 px-4 py-3 border border-slate-300 rounded-md bg-white text-base focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    style={{ minHeight: "48px" }}
                  >
                    <option value="">Selecione o modelo de imagem...</option>
                    {aiModels?.map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.name} ({model.provider})
                      </option>
                    ))}
                  </select>
                </div>

                <Button
                  onClick={handleGeneratePrompt}
                  disabled={isComposing || photos.length === 0}
                  className="w-full h-12 text-base font-semibold"
                  size="lg"
                >
                  {isComposing ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Processando com LLM...
                    </>
                  ) : (
                    "Compor Prompts e Criar Variantes"
                  )}
                </Button>
                
                {photos.length === 0 && (
                  <p className="text-sm text-red-500 text-center font-medium">
                    ⚠️ Adicione pelo menos uma foto na aba "Fotos" para compor os prompts.
                  </p>
                )}
              </CardContent>
            </Card>

            {generatedVariants && (
              <div className="space-y-6">
                <h3 className="text-xl font-bold text-slate-900 px-1">Variantes de Prompt Disponíveis</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {generatedVariants.map((variant, index) => (
                    <Card key={index} className="flex flex-col border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base font-bold text-slate-800">{variant.label}</CardTitle>
                        <CardDescription className="text-sm text-slate-600 mt-1">
                          {variant.explanation}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="flex flex-col flex-1 space-y-4 pt-0">
                        <div className="flex-1 bg-slate-100 p-3 rounded border border-slate-200 max-h-32 overflow-y-auto">
                          <p className="text-xs font-mono text-slate-700 whitespace-pre-wrap leading-relaxed">
                            {variant.prompt}
                          </p>
                        </div>
                        <Button
                          onClick={() => handleGenerateVariant(variant.prompt, index)}
                          disabled={isGenerating || !selectedModelId}
                          className="w-full h-12 mt-auto bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center justify-center gap-2"
                        >
                          {isGenerating ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Gerando Imagem...
                            </>
                          ) : (
                            "Gerar esta Variante"
                          )}
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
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

          {/* Publish Tab */}
          <TabsContent value="publish" className="space-y-6">
            {approvedGen && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Visualização Final */}
                <div className="lg:col-span-1">
                  <Card className="overflow-hidden border border-slate-200 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-bold">Pôster Final</CardTitle>
                      <CardDescription>Esta é a versão do pôster aprovada no QA</CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                      <img
                        src={approvedGen.imageUrl}
                        alt={metadata?.altText || "Pôster aprovado"}
                        className="w-full h-auto object-contain bg-slate-950"
                      />
                    </CardContent>
                  </Card>
                </div>

                {/* Metadados */}
                <div className="lg:col-span-2 space-y-6">
                  <Card className="border border-slate-200 shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-lg font-bold text-slate-800">Metadados de Publicação</CardTitle>
                      <CardDescription>
                        Copiadores rápidos e legendas sugeridas pelo LLM baseados no tema do projeto.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Título */}
                      {metadata?.title && (
                        <div className="space-y-2">
                          <Label className="text-sm font-semibold text-slate-700">Título Sugerido</Label>
                          <div className="flex gap-2">
                            <Input value={metadata.title} readOnly className="bg-slate-50 flex-1" />
                            <Button
                              variant="outline"
                              onClick={() => {
                                navigator.clipboard.writeText(metadata.title || "");
                                toast.success("Título copiado!");
                              }}
                            >
                              Copiar
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Legenda do Post */}
                      {metadata?.caption && (
                        <div className="space-y-2">
                          <Label className="text-sm font-semibold text-slate-700">Legenda (Copy de Publicação)</Label>
                          <div className="relative">
                            <textarea
                              value={metadata.caption}
                              readOnly
                              className="w-full h-32 p-3 bg-slate-50 border border-slate-300 rounded-md text-sm leading-relaxed outline-none resize-none"
                            />
                            <Button
                              size="sm"
                              className="absolute bottom-3 right-3"
                              onClick={() => {
                                navigator.clipboard.writeText(metadata.caption || "");
                                toast.success("Legenda copiada!");
                              }}
                            >
                              Copiar Texto
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Tags */}
                      {metadata?.tags && metadata.tags.length > 0 && (
                        <div className="space-y-2">
                          <Label className="text-sm font-semibold text-slate-700">Hashtags Recomendadas</Label>
                          <div className="flex flex-wrap gap-2 p-3 bg-slate-50 border border-slate-200 rounded-md">
                            {metadata.tags.map((tag, i) => (
                              <span
                                key={i}
                                className="text-xs bg-blue-50 text-blue-600 px-3 py-1.5 rounded-full font-medium cursor-pointer hover:bg-blue-100 transition-colors"
                                onClick={() => {
                                  navigator.clipboard.writeText(tag);
                                  toast.success(`Tag ${tag} copiada!`);
                                }}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                          <p className="text-xs text-slate-500">Dica: clique em uma hashtag individual para copiá-la.</p>
                        </div>
                      )}

                      {/* Alt-Text */}
                      {metadata?.altText && (
                        <div className="space-y-2">
                          <Label className="text-sm font-semibold text-slate-700">Texto Alternativo (Alt-Text de Acessibilidade)</Label>
                          <div className="flex gap-2">
                            <Input value={metadata.altText} readOnly className="bg-slate-50 flex-1 text-sm" />
                            <Button
                              variant="outline"
                              onClick={() => {
                                navigator.clipboard.writeText(metadata.altText || "");
                                toast.success("Alt-Text copiado!");
                              }}
                            >
                              Copiar
                            </Button>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
