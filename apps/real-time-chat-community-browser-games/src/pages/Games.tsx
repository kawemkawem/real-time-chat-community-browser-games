import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import Snake from '../components/games/Snake';
import Game2048 from '../components/games/Game2048';
import Tetris from '../components/games/Tetris';
import Basketball from '../components/games/Basketball';
import Runner from '../components/games/Runner';

export default function Games() {
  return (
    <main className="mx-auto max-w-3xl px-5 pb-24 pt-24">
      <h1 className="font-display text-4xl">Games</h1>
      <p className="text-sm text-muted-foreground">Instant browser games — no downloads.</p>
      <Tabs defaultValue="runner" className="mt-6">
        <TabsList className="flex-wrap h-auto"><TabsTrigger value="runner">🚇 Shark Surfers</TabsTrigger><TabsTrigger value="basketball">🏀 Basketball</TabsTrigger><TabsTrigger value="snake">🐍 Google Snake</TabsTrigger><TabsTrigger value="2048">🔢 2048</TabsTrigger><TabsTrigger value="tetris">🧱 Tetris</TabsTrigger></TabsList>
        <TabsContent value="runner" className="pt-4"><Runner /></TabsContent>
        <TabsContent value="basketball" className="pt-4"><Basketball /></TabsContent>
        <TabsContent value="snake" className="pt-4"><Snake /></TabsContent>
        <TabsContent value="2048" className="pt-4"><Game2048 /></TabsContent>
        <TabsContent value="tetris" className="pt-4"><Tetris /></TabsContent>
      </Tabs>
    </main>
  );
}
