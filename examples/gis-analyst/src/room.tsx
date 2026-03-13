import {RoomShell, RoomShellSidebarButton} from '@sqlrooms/room-shell';
import {ThemeSwitch} from '@sqlrooms/ui';
import {roomStore, RoomPanelTypes} from './store';

export const Room = () => {
  return (
    <RoomShell className="h-screen" roomStore={roomStore}>
      <RoomShell.Sidebar>
        <RoomShell.CommandPalette.Button />
        <RoomShellSidebarButton
          roomPanelType={RoomPanelTypes.enum['ai-chat']}
        />
        <ThemeSwitch />
      </RoomShell.Sidebar>
      <RoomShell.LayoutComposer />
      <RoomShell.LoadingProgress />
      <RoomShell.CommandPalette />
    </RoomShell>
  );
};
