import { Directory, File, Paths } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

const COVER_WIDTH = 1200;
const COVER_RATIO = 16 / 9;

export type PickedCover = {
  uri: string;
  width: number;
  height: number;
};

function goalsDirectory(): Directory {
  const directory = new Directory(Paths.document, 'goals');
  if (!directory.exists) {
    directory.create();
  }
  return directory;
}

export async function storeGoalCover(goalId: string, image: PickedCover): Promise<string> {
  const ratio = image.width / image.height;
  let cropWidth = image.width;
  let cropHeight = image.height;
  let originX = 0;
  let originY = 0;

  if (ratio > COVER_RATIO) {
    cropWidth = Math.round(image.height * COVER_RATIO);
    originX = Math.round((image.width - cropWidth) / 2);
  } else {
    cropHeight = Math.round(image.width / COVER_RATIO);
    originY = Math.round((image.height - cropHeight) / 2);
  }

  const prepared = await manipulateAsync(
    image.uri,
    [
      { crop: { originX, originY, width: cropWidth, height: cropHeight } },
      { resize: { width: COVER_WIDTH } },
    ],
    { compress: 0.82, format: SaveFormat.JPEG },
  );

  const destination = new File(goalsDirectory(), `${goalId}.jpg`);
  if (destination.exists) {
    destination.delete();
  }
  const source = new File(prepared.uri);
  await source.copy(destination);
  return destination.uri;
}

export function deleteGoalCover(coverUri: string | null): void {
  if (!coverUri) {
    return;
  }
  const file = new File(coverUri);
  if (file.exists) {
    file.delete();
  }
}
