import {AiSettingsPanel, Chat} from '@sqlrooms/ai';
import {RoomPanel} from '@sqlrooms/room-shell';
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  SkeletonPane,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useDisclosure,
} from '@sqlrooms/ui';
import {Settings} from 'lucide-react';
import {useRoomStore, RoomPanelTypes} from '../store';

export const AiPanel = () => {
  const currentSessionId = useRoomStore(
    (s) => s.ai.config.currentSessionId || null,
  );
  const isDataAvailable = useRoomStore((state) => state.room.initialized);
  const settingsPanelOpen = useDisclosure();
  const updateProvider = useRoomStore((s) => s.aiSettings.updateProvider);

  return (
    <RoomPanel
      type={RoomPanelTypes.enum['ai-chat']}
      className="flex h-full flex-col overflow-hidden"
    >
      <div className="flex h-full w-full flex-col gap-0 overflow-hidden p-3">
        <Chat>
          <div className="mb-3 flex items-center justify-between gap-2">
            <Chat.Sessions className="w-full" />
            {currentSessionId && (
              <Dialog
                open={settingsPanelOpen.isOpen}
                onOpenChange={(open) => {
                  if (open) {
                    settingsPanelOpen.onOpen();
                  } else {
                    settingsPanelOpen.onClose();
                  }
                }}
              >
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="hover:bg-accent flex shrink-0 items-center justify-center transition-colors"
                    title="AI Settings"
                    size="sm"
                  >
                    <Settings className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="flex h-[80vh] w-[90vw] max-w-3xl flex-col overflow-hidden">
                  <DialogHeader>
                    <DialogTitle>AI Assistant Settings</DialogTitle>
                  </DialogHeader>
                  <Tabs
                    defaultValue="providers"
                    className="flex min-h-0 flex-1 flex-col"
                  >
                    <TabsList className="grid w-full shrink-0 grid-cols-3">
                      <TabsTrigger value="providers">Providers</TabsTrigger>
                      <TabsTrigger value="models">Models</TabsTrigger>
                      <TabsTrigger value="parameters">Parameters</TabsTrigger>
                    </TabsList>
                    <TabsContent
                      value="providers"
                      className="flex-1 overflow-y-auto"
                    >
                      <AiSettingsPanel.ProvidersSettings />
                    </TabsContent>
                    <TabsContent
                      value="models"
                      className="flex-1 overflow-y-auto"
                    >
                      <AiSettingsPanel.ModelsSettings />
                    </TabsContent>
                    <TabsContent
                      value="parameters"
                      className="flex-1 overflow-y-auto"
                    >
                      <AiSettingsPanel.ModelParametersSettings />
                    </TabsContent>
                  </Tabs>
                </DialogContent>
              </Dialog>
            )}
          </div>

          <div className="print-container grow overflow-auto">
            {isDataAvailable ? (
              <Chat.Messages key={currentSessionId} />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center">
                <SkeletonPane className="p-4" />
                <p className="text-muted-foreground mt-4 text-sm">
                  Loading database...
                </p>
              </div>
            )}
          </div>

          <Chat.PromptSuggestions>
            <Chat.PromptSuggestions.Item text="What data is loaded? Show me the schema." />
            <Chat.PromptSuggestions.Item text="Show all features on the map." />
            <Chat.PromptSuggestions.Item text="Find assets within 500m of each other." />
            <Chat.PromptSuggestions.Item text="Summarize the data — row counts, geometry types, coordinate range." />
          </Chat.PromptSuggestions>

          <Chat.Composer placeholder="Ask a spatial question...">
            <Chat.InlineApiKeyInput
              onSaveApiKey={(provider, apiKey) => {
                updateProvider(provider, {apiKey});
              }}
            />
            <div className="flex items-center justify-end gap-2">
              <Chat.PromptSuggestions.VisibilityToggle />
              <Chat.ModelSelector />
            </div>
          </Chat.Composer>
        </Chat>
      </div>
    </RoomPanel>
  );
};
