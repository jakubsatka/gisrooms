import {QueryEditorPanel, QueryResultPanel} from '@sqlrooms/sql-editor';
import {RoomPanel} from '@sqlrooms/room-shell';
import {RoomPanelTypes} from '../store';

export const SqlEditorPanel = () => {
  return (
    <RoomPanel
      type={RoomPanelTypes.enum['sql-editor']}
      className="flex flex-col"
    >
      <QueryEditorPanel className="h-1/2 min-h-0" />
      <QueryResultPanel className="h-1/2 min-h-0" />
    </RoomPanel>
  );
};
