import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useRoute, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { toast } from "sonner";

export default function QAReview() {
  const { user } = useAuth();
  const [, params] = useRoute("/qa/:generationId");
  const [, setLocation] = useLocation();
  const generationId = params?.generationId ? parseInt(params.generationId) : null;

  const [scores, setScores] = useState({
    subjectLikeness: 3,
    styleFidelity: 3,
    copyQuality: 3,
    composition: 3,
    novelty: 3,
  });
  const [notes, setNotes] = useState("");
  const [revisionNotes, setRevisionNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Queries
  // First get the generation to find its projectId
  const [projectId, setProjectId] = useState<number | null>(null);
  const { data: generation, isLoading: genLoading } = trpc.generations.getById.useQuery(
    { projectId: projectId || 0, id: generationId || 0 },
    { enabled: !!generationId && !!projectId }
  );

  // Get all projects to find which one contains this generation
  const { data: allProjects } = trpc.projects.list.useQuery(undefined, {
    enabled: !!generationId && !projectId,
  });

  useEffect(() => {
    if (allProjects && generationId && !projectId) {
      // This is a simplified approach - in production, you'd want to query generations directly
      if (allProjects.length > 0) {
        setProjectId(allProjects[0].id);
      }
    }
  }, [allProjects, generationId, projectId]);

  const { data: qaReview } = trpc.qaReviews.getByGeneration.useQuery(
    { generationId: generationId || 0 },
    { enabled: !!generationId }
  );

  // Mutations
  const submitReviewMutation = trpc.qaReviews.submit.useMutation();
  const approveMutation = trpc.qaReviews.approve.useMutation();

  const handleSubmitReview = async () => {
    if (!generationId || !generation) return;

    setIsSubmitting(true);
    try {
      const result = await submitReviewMutation.mutateAsync({
        generationId,
        projectId: generation.projectId,
        scores,
        notes,
      });

      toast.success("Revisão submetida com sucesso!");
    } catch (error) {
      toast.error("Erro ao submeter revisão");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApprove = async () => {
    if (!qaReview) return;

    setIsSubmitting(true);
    try {
      await approveMutation.mutateAsync({
        qaReviewId: qaReview.id,
        projectId: generation?.projectId || 0,
        revisionNotes,
      });

      toast.success("Imagem aprovada!");
      setLocation("/");
    } catch (error) {
      toast.error("Erro ao aprovar imagem");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!generationId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-600">Geração não encontrada</p>
      </div>
    );
  }

  if (genLoading) {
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
          <h1 className="text-3xl font-bold text-slate-900">Avaliação de Qualidade</h1>
          <p className="text-slate-600">Revise a imagem gerada usando a rubrica de 5 critérios</p>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Image Preview */}
          <div className="lg:col-span-1">
            <Card>
              <CardContent className="p-0">
                {generation?.imageUrl ? (
                  <img src={generation.imageUrl} alt="Generated" className="w-full h-auto rounded-t-lg" />
                ) : (
                  <div className="w-full h-64 bg-slate-200 flex items-center justify-center rounded-t-lg">
                    <Loader2 className="animate-spin w-8 h-8 text-slate-400" />
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* QA Form */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Rubrica de Avaliação</CardTitle>
                <CardDescription>Avalie cada critério de 1 a 5</CardDescription>
              </CardHeader>
              <CardContent className="space-y-8">
                {/* Semelhança do Sujeito */}
                <div>
                  <div className="flex justify-between mb-2">
                    <Label className="text-base font-semibold">Semelhança do Sujeito</Label>
                    <span className="text-lg font-bold text-blue-600">{scores.subjectLikeness}</span>
                  </div>
                  <Slider
                    value={[scores.subjectLikeness]}
                    onValueChange={(value) => setScores({ ...scores, subjectLikeness: value[0] })}
                    min={1}
                    max={5}
                    step={1}
                    className="w-full"
                  />
                  <p className="text-xs text-slate-500 mt-2">
                    Quão bem as pessoas na imagem se assemelham às fotos enviadas?
                  </p>
                </div>

                {/* Fidelidade ao Estilo */}
                <div>
                  <div className="flex justify-between mb-2">
                    <Label className="text-base font-semibold">Fidelidade ao Estilo</Label>
                    <span className="text-lg font-bold text-blue-600">{scores.styleFidelity}</span>
                  </div>
                  <Slider
                    value={[scores.styleFidelity]}
                    onValueChange={(value) => setScores({ ...scores, styleFidelity: value[0] })}
                    min={1}
                    max={5}
                    step={1}
                    className="w-full"
                  />
                  <p className="text-xs text-slate-500 mt-2">
                    A imagem segue fielmente o estilo de design selecionado?
                  </p>
                </div>

                {/* Qualidade do Copy */}
                <div>
                  <div className="flex justify-between mb-2">
                    <Label className="text-base font-semibold">Qualidade do Copy</Label>
                    <span className="text-lg font-bold text-blue-600">{scores.copyQuality}</span>
                  </div>
                  <Slider
                    value={[scores.copyQuality]}
                    onValueChange={(value) => setScores({ ...scores, copyQuality: value[0] })}
                    min={1}
                    max={5}
                    step={1}
                    className="w-full"
                  />
                  <p className="text-xs text-slate-500 mt-2">
                    Os textos são legíveis e bem integrados à composição?
                  </p>
                </div>

                {/* Composição */}
                <div>
                  <div className="flex justify-between mb-2">
                    <Label className="text-base font-semibold">Composição</Label>
                    <span className="text-lg font-bold text-blue-600">{scores.composition}</span>
                  </div>
                  <Slider
                    value={[scores.composition]}
                    onValueChange={(value) => setScores({ ...scores, composition: value[0] })}
                    min={1}
                    max={5}
                    step={1}
                    className="w-full"
                  />
                  <p className="text-xs text-slate-500 mt-2">
                    A composição visual é equilibrada e atraente?
                  </p>
                </div>

                {/* Novidade */}
                <div>
                  <div className="flex justify-between mb-2">
                    <Label className="text-base font-semibold">Novidade</Label>
                    <span className="text-lg font-bold text-blue-600">{scores.novelty}</span>
                  </div>
                  <Slider
                    value={[scores.novelty]}
                    onValueChange={(value) => setScores({ ...scores, novelty: value[0] })}
                    min={1}
                    max={5}
                    step={1}
                    className="w-full"
                  />
                  <p className="text-xs text-slate-500 mt-2">
                    A imagem é criativa e original?
                  </p>
                </div>

                {/* Notes */}
                <div>
                  <Label htmlFor="notes" className="text-base font-semibold">
                    Notas da Revisão
                  </Label>
                  <Textarea
                    id="notes"
                    placeholder="Adicione observações sobre a imagem..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-2 h-24"
                  />
                </div>

                {/* Average Score */}
                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-sm text-slate-600">Pontuação Média</p>
                  <p className="text-3xl font-bold text-blue-600">
                    {(
                      (scores.subjectLikeness +
                        scores.styleFidelity +
                        scores.copyQuality +
                        scores.composition +
                        scores.novelty) /
                      5
                    ).toFixed(1)}
                  </p>
                </div>

                {/* Submit Button */}
                <Button
                  onClick={handleSubmitReview}
                  disabled={isSubmitting}
                  className="w-full"
                  size="lg"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Submetendo...
                    </>
                  ) : (
                    "Submeter Revisão"
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Approval Section */}
            {qaReview && (
              <Card>
                <CardHeader>
                  <CardTitle>Aprovação Final</CardTitle>
                  <CardDescription>
                    Pontuação Média: {qaReview.averageScore ? (qaReview.averageScore as any).toFixed(1) : "N/A"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="revisionNotes" className="text-base font-semibold">
                      Notas para Próxima Iteração
                    </Label>
                    <Textarea
                      id="revisionNotes"
                      placeholder="Sugestões para melhorias..."
                      value={revisionNotes}
                      onChange={(e) => setRevisionNotes(e.target.value)}
                      className="mt-2 h-24"
                    />
                  </div>

                  <Button
                    onClick={handleApprove}
                    disabled={isSubmitting}
                    className="w-full bg-green-600 hover:bg-green-700"
                    size="lg"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Aprovando...
                      </>
                    ) : (
                      "Aprovar e Finalizar"
                    )}
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
