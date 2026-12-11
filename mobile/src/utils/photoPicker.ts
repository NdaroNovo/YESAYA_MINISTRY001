/**
 * Kuchagua picha ya wasifu kutoka kwenye simu.
 *
 * Inahitaji packages `expo-image-picker` na `expo-image-manipulator` (hazipo bado kwenye package.json).
 * Zikiongezwa (`npx expo install expo-image-picker expo-image-manipulator`), badilisha
 * PHOTO_PICKER_AVAILABLE kuwa true na tumia utekelezaji ulio kwenye maoni hapa chini.
 * Server inakubali JPG/PNG/WEBP hadi 512 KB, kwa hiyo picha inapunguzwa (400px, ubora 0.8) kabla ya kutumwa.
 */

export const PHOTO_PICKER_AVAILABLE = false;

/** Upana wa picha baada ya kupunguzwa, na ubora wa JPEG (0-1). */
export const PHOTO_MAX_WIDTH = 400;
export const PHOTO_QUALITY = 0.8;

/**
 * Mfungulie mtumiaji kuchagua picha; inarudisha data URL (`data:image/jpeg;base64,...`)
 * au null kama ameghairi / picker haipo.
 */
export async function pickProfilePhoto(): Promise<string | null> {
  if (!PHOTO_PICKER_AVAILABLE) return null;

  // Utekelezaji (baada ya kuongeza packages):
  //
  // import * as ImagePicker from "expo-image-picker";
  // import * as ImageManipulator from "expo-image-manipulator";
  //
  // const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  // if (!permission.granted) return null;
  // const result = await ImagePicker.launchImageLibraryAsync({
  //   mediaTypes: ImagePicker.MediaTypeOptions.Images,
  //   allowsEditing: true,
  //   aspect: [1, 1],
  //   quality: 1,
  // });
  // if (result.canceled || !result.assets?.length) return null;
  // const resized = await ImageManipulator.manipulateAsync(
  //   result.assets[0].uri,
  //   [{ resize: { width: PHOTO_MAX_WIDTH } }],
  //   { compress: PHOTO_QUALITY, format: ImageManipulator.SaveFormat.JPEG, base64: true }
  // );
  // return resized.base64 ? `data:image/jpeg;base64,${resized.base64}` : null;
  return null;
}
