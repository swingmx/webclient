import * as icons from "@/icons";
import { ContextSrc } from "@/enums";
import { Option, Playlist } from "@/interfaces";
import { getTracksInPath } from "@/requests/folders";

import useModal from "@/stores/modal";
import useTracklist from "@/stores/queue/tracklist";

import { addFolderToPlaylist } from "@/requests/playlists";
import { getAddToPlaylistOptions, grouped } from "./utils";
import { useT } from "@/i18n";

const { t } = useT();

export default async (path: string) => {
  const modal = useModal();

  const play_next = <Option>{
    label: t('Menus.Common.PlayNext'),
    action: () => {
      getTracksInPath(path).then((tracks) => {
        const store = useTracklist();
        store.insertAfterCurrent(tracks);
      });
    },
    icon: icons.PlayNextIcon,
  };

  const add_to_queue = <Option>{
    label: t('Menus.Common.AddToQueue'),
    action: () => {
      getTracksInPath(path).then((tracks) => {
        const store = useTracklist();
        store.addTracks(tracks);
      });
    },
    icon: icons.AddToQueueIcon,
  };

  // Action for each playlist option
  const AddToPlaylistAction = (playlist: Playlist) => {
    addFolderToPlaylist(playlist, path);
  };

  const add_to_playlist = <Option>{
    label: t('Menus.Common.AddToPlaylist'),
    children: () =>
      getAddToPlaylistOptions(AddToPlaylistAction, {
        path,
        playlist_name: (() => {
          if (path.endsWith("/")) {
            path = path.slice(0, -1);
          }

          return path.split("/").pop();
        })(),
      }),
    icon: icons.PlusIcon,
  };

  return grouped([play_next, add_to_queue], [add_to_playlist]);
};
