import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import * as Linking from "expo-linking";
import { useCallback, useState } from "react";
import { Share, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Button, Dialog, IconButton, Snackbar, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_COLORS } from "@/constants/app";
import { DIALOG_SURFACE_STYLE } from "@/theme/paper";
import { getDataLayer, type ItemGroup, type LinkRecord } from "@/data";
import { GroupNameLabel } from "@/screens/shared/GroupNameLabel";
import { getLinksCopy } from "@/localization/screens/links";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { deleteLink, toggleLinkFavorite } from "./links.logic";

export default function LinkDetailScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getLinksCopy(settings.language);
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const linkId = Array.isArray(params.id) ? params.id[0] : params.id;
  const [link, setLink] = useState<LinkRecord | null>(null);
  const [groups, setGroups] = useState<ItemGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [message, setMessage] = useState("");

  const loadLink = useCallback(async () => {
  try {
    const data = await getDataLayer();
    const [item, itemGroups] = await Promise.all([linkId ? data.links.getById(linkId) : null, data.groups.list("link")]);
    setLink(item);
    setGroups(itemGroups);
  }
    catch { setMessage(copy.loadError); setLink(null); }
    finally { setLoading(false); }
  }, [copy.loadError, linkId]);
  useFocusEffect(useCallback(() => { void loadLink(); }, [loadLink]));

  const toggleFavorite = async () => {
    if (!link) return;
    try { await toggleLinkFavorite((await getDataLayer()).links, link); setLink({ ...link, isFavorite: !link.isFavorite }); }
    catch { setMessage(copy.favoriteError); }
  };
  const openLink = async () => {
    if (!link) return;
    try { await Linking.openURL(link.url); }
    catch { setMessage(copy.openError); }
  };
  const shareLink = async () => {
    if (!link) return;
    try { await Share.share({ message: `${link.title}\n${link.url}` }); }
    catch { setMessage(copy.openError); }
  };
  const removeLink = async () => {
    if (!link) return;
    try {
      await deleteLink((await getDataLayer()).links, link);
      if (router.canGoBack()) router.back(); else router.replace("/(tabs)/links");
    } catch { setMessage(copy.deleteError); }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "left", "right", "bottom"]}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View style={{ flex: 1 }}>
        <View style={{ height: 52, flexDirection: "row", alignItems: "center", paddingHorizontal: 8 }}>
          <IconButton icon="arrow-left" accessibilityLabel={copy.cancel} onPress={() => router.back()} />
          <View style={{ flex: 1 }} />
          {link ? <IconButton icon={link.isFavorite ? "star" : "star-outline"} iconColor={APP_COLORS.warning} accessibilityLabel={link.isFavorite ? copy.removeFavorite : copy.addFavorite} onPress={() => void toggleFavorite()} /> : null}
          <IconButton icon="pencil-outline" accessibilityLabel={copy.edit} disabled={!link} onPress={() => link && router.push({ pathname: "/link/add", params: { id: link.id } })} />
          <IconButton icon="delete-outline" iconColor={APP_COLORS.highPriority} accessibilityLabel={copy.confirmDelete} disabled={!link} onPress={() => setDeleteVisible(true)} />
        </View>
        {loading ? null : link ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: APP_COLORS.linksLight, alignItems: "center", justifyContent: "center" }}><MaterialCommunityIcons name="link-variant" size={22} color={APP_COLORS.links} /></View>
              <Text variant="titleLarge" style={{ flex: 1, fontFamily: "Inter_600SemiBold", color: theme.colors.onSurface }}>{link.title}</Text>
              <IconButton icon={link.isFavorite ? "star" : "star-outline"} iconColor={APP_COLORS.warning} accessibilityLabel={link.isFavorite ? copy.removeFavorite : copy.addFavorite} onPress={() => void toggleFavorite()} />
            </View>
            <Text variant="bodyMedium" onPress={() => void openLink()} style={{ marginTop: 8, marginBottom: 20, color: APP_COLORS.primary }}>{link.url}</Text>
            <GroupNameLabel groupId={link.groupId} groups={groups} />
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurface, lineHeight: 24 }}>{link.description || copy.noDescription}</Text>
            <View style={{ marginTop: 24, borderWidth: 1, borderColor: theme.colors.outlineVariant, borderRadius: 12, overflow: "hidden" }}>
              <Button icon="open-in-new" mode="text" contentStyle={{ height: 48, justifyContent: "flex-start" }} onPress={() => void openLink()}>{copy.openLink}</Button>
              <Button icon="share-variant-outline" mode="text" contentStyle={{ height: 48, justifyContent: "flex-start" }} onPress={() => void shareLink()}>{copy.shareLink}</Button>
            </View>
          </View>
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}><Text style={{ color: theme.colors.onSurfaceVariant, textAlign: "center" }}>{message || copy.loadError}</Text><Button onPress={() => router.back()}>{copy.cancel}</Button></View>
        )}
        <Dialog visible={deleteVisible} onDismiss={() => setDeleteVisible(false)} style={DIALOG_SURFACE_STYLE}>
          <Dialog.Title>{copy.deleteConfirmTitle}</Dialog.Title><Dialog.Content><Text>{copy.deleteConfirmation}</Text></Dialog.Content>
          <Dialog.Actions><Button onPress={() => setDeleteVisible(false)}>{copy.cancel}</Button><Button textColor={APP_COLORS.highPriority} onPress={() => void removeLink()}>{copy.confirmDelete}</Button></Dialog.Actions>
        </Dialog>
        <Snackbar visible={Boolean(message)} onDismiss={() => setMessage("")}>{message}</Snackbar>
      </View>
    </SafeAreaView>
  );
}
