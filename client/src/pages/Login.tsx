import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { ShieldCheck, Eye, EyeOff } from "lucide-react";

export default function Login() {
  const [, setLocation] = useLocation();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const loginMutation = trpc.auth.login.useMutation();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      toast.error("Por favor, digite a senha de acesso.");
      return;
    }

    setIsLoading(true);
    try {
      await loginMutation.mutateAsync({ password });
      toast.success("Autenticação realizada com sucesso!");
      
      // Pequeno delay para garantir que o cookie foi gravado antes do redirecionamento
      setTimeout(() => {
        setLocation("/");
        window.location.reload();
      }, 500);
    } catch (error: any) {
      toast.error(error?.message || "Senha incorreta. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-950 px-4">
      {/* Background gradients for premium visual style */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[40%] -left-[20%] w-[80%] h-[80%] rounded-full bg-gradient-to-tr from-purple-100 to-indigo-100 dark:from-purple-950/20 dark:to-indigo-950/20 blur-3xl opacity-70" />
        <div className="absolute -bottom-[40%] -right-[20%] w-[80%] h-[80%] rounded-full bg-gradient-to-br from-indigo-100 to-sky-100 dark:from-indigo-950/20 dark:to-sky-950/20 blur-3xl opacity-70" />
      </div>

      <Card className="relative z-10 w-full max-w-[400px] border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/85 backdrop-blur-xl shadow-2xl rounded-2xl overflow-hidden p-2">
        <CardHeader className="space-y-4 text-center pt-8 pb-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/50">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <CardTitle className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              Poster AI Generator
            </CardTitle>
            <CardDescription className="text-sm text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
              Crie pôsteres artísticos incríveis com IA. Escolha entre 10 estilos de design únicos, personalize com suas fotos e textos, e gere imagens profissionais em segundos.
            </CardDescription>
          </div>
        </CardHeader>
        
        <form onSubmit={handleLogin}>
          <CardContent className="space-y-6 py-4">
            <div className="space-y-2">
              <Label 
                htmlFor="password" 
                className="text-sm font-medium leading-none text-slate-700 dark:text-slate-300"
              >
                Senha de Acesso
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Digite a senha..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  autoFocus
                  className="pr-12 h-12 rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 focus-visible:ring-indigo-500 focus-visible:border-indigo-500 transition-all text-base"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center h-8 w-8 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all focus:outline-none"
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>
          </CardContent>
          
          <CardFooter className="pt-2 pb-8 flex flex-col gap-4">
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 text-base font-medium rounded-xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white shadow-lg shadow-indigo-500/10 hover:shadow-indigo-500/20 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? "Autenticando..." : "Entrar no Painel"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
