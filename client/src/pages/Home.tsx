import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Plus } from "lucide-react";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const { data: designStyles, isLoading: designsLoading } = trpc.designStyles.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const { data: projects, isLoading: projectsLoading } = trpc.projects.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const createProjectMutation = trpc.projects.create.useMutation();
  const [isCreating, setIsCreating] = useState<number | null>(null);

  const handleCreateProject = async (styleId: number, styleName: string) => {
    setIsCreating(styleId);
    try {
      const result = await createProjectMutation.mutateAsync({
        designStyleId: styleId,
        title: `Novo Projeto - ${styleName}`,
      });
      if (result.success && result.projectId) {
        toast.success("Projeto criado com sucesso!");
        setLocation(`/projects/${result.projectId}`);
      } else {
        toast.error("Erro ao criar projeto");
      }
    } catch (error) {
      console.error(error);
      toast.error("Erro ao criar projeto");
    } finally {
      setIsCreating(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin w-8 h-8" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex flex-col items-center justify-center px-4">
        <div className="max-w-2xl text-center">
          <h1 className="text-5xl font-bold text-white mb-6">Poster AI Generator</h1>
          <p className="text-xl text-slate-300 mb-8">
            Crie pôsteres artísticos incríveis com IA. Escolha entre 10 estilos de design únicos, personalize com suas fotos e textos, e gere imagens profissionais em segundos.
          </p>
          <Button
            size="lg"
            onClick={() => (window.location.href = getLoginUrl())}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Entrar com Manus
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Poster AI Generator</h1>
            <p className="text-slate-600">Bem-vindo, {user?.name || "usuário"}!</p>
          </div>
          {projects && projects.length > 0 && (
            <Button onClick={() => document.getElementById("recent-projects")?.scrollIntoView({ behavior: "smooth" })} variant="outline">
              Meus Projetos
            </Button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-12">
        {/* Meus Projetos Section */}
        {projects && projects.length > 0 && (
          <section id="recent-projects" className="mb-16">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-bold text-slate-900">Meus Projetos Recentes</h2>
              <Button onClick={() => document.getElementById("styles-gallery")?.scrollIntoView({ behavior: "smooth" })} className="gap-2">
                <Plus className="w-4 h-4" />
                Novo Projeto
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.slice(0, 6).map((project) => (
                <Card
                  key={project.id}
                  className="cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => setLocation(`/projects/${project.id}`)}
                >
                  <CardHeader>
                    <CardTitle className="line-clamp-2">{project.title}</CardTitle>
                    <CardDescription>{new Date(project.createdAt).toLocaleDateString("pt-BR")}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-600">Status: {project.status}</span>
                      <span className="text-xs bg-slate-100 px-3 py-1 rounded-full">v{project.version}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Design Styles Gallery */}
        <section id="styles-gallery">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Escolha um Estilo de Design</h2>
            <p className="text-slate-600">Selecione um dos 10 estilos únicos para começar seu projeto</p>
          </div>

          {designsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="animate-spin w-8 h-8" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {designStyles?.map((style) => (
                <Card
                  key={style.id}
                  className="cursor-pointer hover:shadow-xl transition-all hover:scale-105 overflow-hidden flex flex-col"
                  onClick={() => isCreating === null && handleCreateProject(style.id, style.name)}
                >
                  {style.previewImageUrl && (
                    <div className="w-full h-48 bg-slate-200 overflow-hidden">
                      <img
                        src={style.previewImageUrl}
                        alt={style.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <CardHeader>
                    <CardTitle className="text-lg">{style.name}</CardTitle>
                    <CardDescription className="line-clamp-2">{style.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="mt-auto pt-4">
                    <Button 
                      className="w-full gap-2" 
                      variant="outline"
                      disabled={isCreating !== null}
                    >
                      {isCreating === style.id ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Criando...
                        </>
                      ) : (
                        "Usar este Estilo"
                      )}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
