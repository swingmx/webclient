import { paths } from "@/config";
import useAxios from "../useAxios";

export async function findLyrics(
  title: string,
  artist: string,
  filepath: string,
  album: string,
  trackhash: string,
  wbw = false
) {
  const { data } = await useAxios({
    url: paths.api.plugins + "/lyrics/search",
    props: {
      trackhash,
      title,
      artist,
      filepath,
      album,
      wbw,
    },
  });

  return data;
}

