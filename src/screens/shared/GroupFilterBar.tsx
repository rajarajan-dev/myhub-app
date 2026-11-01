import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Button, Chip, Dialog, IconButton, Menu, Portal, Text, TextInput, useTheme } from "react-native-paper";
import type { ItemGroup } from "@/data";
import { APP_COLORS } from "@/constants/app";
import { DEFAULT_GROUP_COLOR, type GroupColor } from "@/constants/groups";
import { getGroupsCopy } from "@/localization/screens/groups";
import { DIALOG_SURFACE_STYLE } from "@/theme/paper";
import { GroupColorPicker } from "./GroupColorPicker";

type Props = {
  groups: ItemGroup[];
  selectedGroupId: string | null | undefined;
  language: "en" | "ta" | "hi";
  onSelect: (groupId: string | null | undefined) => void;
  onCreate: (name: string, color: GroupColor) => Promise<void>;
  onRename: (id: string, name: string) => Promise<void>;
  onSetColor: (id: string, color: GroupColor) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
};

export function GroupFilterBar({ groups, selectedGroupId, language, onSelect, onCreate, onRename, onSetColor, onDelete }: Props) {
  const theme = useTheme();
  const copy = getGroupsCopy(language);
  const selectedGroup = groups.find((group) => group.id === selectedGroupId);
  const [menuVisible, setMenuVisible] = useState(false);
  const [groupMenuVisible, setGroupMenuVisible] = useState(false);
  const [dialog, setDialog] = useState<"create" | "manage" | null>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState<GroupColor>(DEFAULT_GROUP_COLOR);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const create = async () => {
    if (!name.trim()) return;
    setSaving(true); setError("");
    try { await onCreate(name, color); setName(""); setColor(DEFAULT_GROUP_COLOR); setDialog(null); }
    catch { setError(copy.createError); }
    finally { setSaving(false); }
  };
  const updateColor = async (group: ItemGroup, nextColor: GroupColor) => {
    if (group.color === nextColor) return;
    setSaving(true); setError("");
    try { await onSetColor(group.id, nextColor); }
    catch { setError(copy.updateError); }
    finally { setSaving(false); }
  };
  const rename = async (group: ItemGroup) => {
    const nextName = (drafts[group.id] ?? group.name).trim();
    if (!nextName) return;
    if (nextName === group.name) { setDialog(null); return; }
    setSaving(true); setError("");
    try { await onRename(group.id, nextName); setDrafts((current) => { const next = { ...current }; delete next[group.id]; return next; }); setDialog(null); }
    catch { setError(copy.updateError); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!deleteId) return;
    setSaving(true); setError("");
    try { await onDelete(deleteId); setDeleteId(null); }
    catch { setError(copy.deleteError); }
    finally { setSaving(false); }
  };

  return (
    <View style={{ marginBottom: 12, flexDirection: "row", alignItems: "center" }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, alignItems: "center", paddingRight: 4 }}>
        <Chip
          compact
          selected={selectedGroupId === undefined}
          showSelectedCheck={false}
          onPress={() => onSelect(undefined)}
          style={{ backgroundColor: APP_COLORS.white, borderWidth: selectedGroupId === undefined ? 1.5 : 1, borderColor: selectedGroupId === undefined ? APP_COLORS.primary : APP_COLORS.border }}
          textStyle={{ color: selectedGroupId === undefined ? APP_COLORS.primary : APP_COLORS.textSecondary }}
        >{copy.all}</Chip>
        <Chip
          compact
          selected={selectedGroupId === null}
          showSelectedCheck={false}
          onPress={() => onSelect(null)}
          style={{ backgroundColor: APP_COLORS.white, borderWidth: selectedGroupId === null ? 1.5 : 1, borderColor: selectedGroupId === null ? APP_COLORS.primary : APP_COLORS.border }}
          textStyle={{ color: selectedGroupId === null ? APP_COLORS.primary : APP_COLORS.textSecondary }}
        >{copy.ungrouped}</Chip>
        {groups.length > 0 ? (
          <Menu
            visible={groupMenuVisible}
            onDismiss={() => setGroupMenuVisible(false)}
            contentStyle={{ backgroundColor: APP_COLORS.white, borderRadius: 8 }}
            anchor={(
              <Button
                compact
                mode="outlined"
                onPress={() => setGroupMenuVisible(true)}
                icon={() => <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>{selectedGroup ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: selectedGroup.color }} /> : null}<MaterialCommunityIcons name="chevron-down" size={18} color={APP_COLORS.textSecondary} /></View>}
                accessibilityLabel={selectedGroup?.name ?? copy.groups}
                style={{ borderRadius: 8, borderColor: APP_COLORS.border, backgroundColor: APP_COLORS.white }}
                contentStyle={{ minHeight: 36, flexDirection: "row-reverse", paddingHorizontal: 8 }}
                textColor={APP_COLORS.textPrimary}
              >
                {selectedGroup?.name ?? copy.groups}
              </Button>
            )}
          >
            {groups.map((group) => (
              <Menu.Item
                key={group.id}
                leadingIcon={selectedGroupId === group.id ? "radiobox-marked" : "radiobox-blank"}
                title={<View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><Text numberOfLines={1} style={{ color: theme.colors.onSurface }}>{group.name}</Text><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: group.color }} /></View>}
                onPress={() => { onSelect(group.id); setGroupMenuVisible(false); }}
              />
            ))}
          </Menu>
        ) : null}
      </ScrollView>
      <Menu visible={menuVisible} onDismiss={() => setMenuVisible(false)} contentStyle={{ backgroundColor: APP_COLORS.white, borderRadius: 8 }} anchor={<IconButton icon="folder-cog-outline" size={20} accessibilityLabel={copy.manage} onPress={() => setMenuVisible(true)} />}>
        <Menu.Item leadingIcon="folder-plus-outline" title={copy.create} onPress={() => { setMenuVisible(false); setName(""); setColor(DEFAULT_GROUP_COLOR); setError(""); setDialog("create"); }} />
        <Menu.Item leadingIcon="folder-edit-outline" title={copy.manage} onPress={() => { setMenuVisible(false); setError(""); setDialog("manage"); }} />
      </Menu>
      <Portal>
      <Dialog visible={dialog === "create"} onDismiss={() => setDialog(null)} style={DIALOG_SURFACE_STYLE}>
        <Dialog.Title>{copy.create}</Dialog.Title>
        <Dialog.Content>
          <TextInput mode="outlined" label={copy.name} value={name} onChangeText={setName} autoFocus maxLength={300} />
          <GroupColorPicker value={color} onChange={setColor} />
          {error ? <Text style={{ color: theme.colors.error, marginTop: 8 }}>{error}</Text> : null}
        </Dialog.Content>
        <Dialog.Actions><Button onPress={() => setDialog(null)}>{copy.cancel}</Button><Button disabled={saving || !name.trim()} loading={saving} onPress={() => void create()}>{copy.save}</Button></Dialog.Actions>
      </Dialog>
      <Dialog visible={dialog === "manage"} onDismiss={() => setDialog(null)} style={DIALOG_SURFACE_STYLE}>
        <Dialog.Title>{copy.manage}</Dialog.Title>
        <Dialog.ScrollArea style={{ maxHeight: 360, paddingHorizontal: 20 }}>
          <ScrollView contentContainerStyle={{ paddingTop: 10 }}>
            {groups.length === 0 ? <Text style={{ color: theme.colors.onSurfaceVariant, marginBottom: 16 }}>{copy.empty}</Text> : groups.map((group) => (
              <View key={group.id} style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <TextInput mode="outlined" dense style={{ flex: 1 }} value={drafts[group.id] ?? group.name} onChangeText={(value) => setDrafts((current) => ({ ...current, [group.id]: value }))} accessibilityLabel={`${copy.rename}: ${group.name}`} />
                  <IconButton icon="check" accessibilityLabel={`${copy.rename}: ${group.name}`} disabled={saving || !(drafts[group.id] ?? group.name).trim()} onPress={() => void rename(group)} />
                  <IconButton icon="delete-outline" accessibilityLabel={`${copy.delete}: ${group.name}`} disabled={saving} onPress={() => setDeleteId(group.id)} />
                </View>
                <GroupColorPicker value={group.color} onChange={(nextColor) => void updateColor(group, nextColor)} size={22} />
              </View>
            ))}
            {error ? <Text style={{ color: theme.colors.error }}>{error}</Text> : null}
          </ScrollView>
        </Dialog.ScrollArea>
        <Dialog.Actions><Button onPress={() => setDialog(null)}>{copy.cancel}</Button><Button icon="plus" onPress={() => { setDialog("create"); setName(""); }}>{copy.create}</Button></Dialog.Actions>
      </Dialog>
      <Dialog visible={Boolean(deleteId)} onDismiss={() => setDeleteId(null)} style={DIALOG_SURFACE_STYLE}>
        <Dialog.Title>{copy.deleteTitle}</Dialog.Title><Dialog.Content><Text>{copy.deleteMessage}</Text></Dialog.Content>
        <Dialog.Actions><Button onPress={() => setDeleteId(null)}>{copy.cancel}</Button><Button textColor={theme.colors.error} loading={saving} onPress={() => void remove()}>{copy.confirm}</Button></Dialog.Actions>
      </Dialog>
      </Portal>
    </View>
  );
}

type GroupPickerProps = {
  groups: ItemGroup[];
  groupId: string | null;
  language: "en" | "ta" | "hi";
  onChange: (id: string | null) => void;
  onCreate: (name: string, color: GroupColor) => Promise<ItemGroup>;
  onRename: (id: string, name: string) => Promise<void>;
  onSetColor: (id: string, color: GroupColor) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
};

export function GroupPicker({ groups, groupId, language, onChange, onCreate, onRename, onSetColor, onDelete }: GroupPickerProps) {
  const [visible, setVisible] = useState(false);
  const [dialog, setDialog] = useState<"create" | "manage" | null>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState<GroupColor>(DEFAULT_GROUP_COLOR);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const theme = useTheme();
  const copy = getGroupsCopy(language);
  const selectedGroup = groups.find((group) => group.id === groupId);
  const selected = selectedGroup?.name ?? copy.ungrouped;
  const create = async () => {
    if (!name.trim()) return;
    setSaving(true); setError("");
    try { const group = await onCreate(name, color); onChange(group.id); setName(""); setColor(DEFAULT_GROUP_COLOR); setDialog(null); }
    catch { setError(copy.createError); }
    finally { setSaving(false); }
  };
  const updateColor = async (group: ItemGroup, nextColor: GroupColor) => {
    if (group.color === nextColor) return;
    setSaving(true); setError("");
    try { await onSetColor(group.id, nextColor); }
    catch { setError(copy.updateError); }
    finally { setSaving(false); }
  };
  const rename = async (group: ItemGroup) => {
    const nextName = (drafts[group.id] ?? group.name).trim();
    if (!nextName) return;
    if (nextName === group.name) { setDialog(null); return; }
    setSaving(true); setError("");
    try { await onRename(group.id, nextName); setDrafts((current) => { const next = { ...current }; delete next[group.id]; return next; }); setDialog(null); }
    catch { setError(copy.updateError); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!deleteId) return;
    setSaving(true); setError("");
    try { await onDelete(deleteId); if (groupId === deleteId) onChange(null); setDeleteId(null); }
    catch { setError(copy.deleteError); }
    finally { setSaving(false); }
  };
  return (
    <>
      <Menu visible={visible} onDismiss={() => setVisible(false)} contentStyle={{ backgroundColor: APP_COLORS.white, borderRadius: 8 }} anchor={<Button mode="outlined" contentStyle={{ justifyContent: "flex-start" }} onPress={() => setVisible(true)} style={{ marginVertical: 8 }} textColor={theme.colors.onSurface}><View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><Text style={{ color: theme.colors.onSurface }}>{copy.group}: {selected}</Text>{selectedGroup ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: selectedGroup.color }} /> : null}</View></Button>}>
        <Menu.Item title={copy.ungrouped} leadingIcon={groupId === null ? "radiobox-marked" : "radiobox-blank"} onPress={() => { onChange(null); setVisible(false); }} />
        {groups.map((group) => <Menu.Item key={group.id} title={<View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><Text numberOfLines={1} style={{ color: theme.colors.onSurface }}>{group.name}</Text><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: group.color }} /></View>} leadingIcon={group.id === groupId ? "radiobox-marked" : "radiobox-blank"} onPress={() => { onChange(group.id); setVisible(false); }} />)}
        <Menu.Item leadingIcon="folder-plus-outline" title={copy.create} onPress={() => { setVisible(false); setName(""); setColor(DEFAULT_GROUP_COLOR); setError(""); setDialog("create"); }} />
        <Menu.Item leadingIcon="folder-edit-outline" title={copy.manage} onPress={() => { setVisible(false); setError(""); setDialog("manage"); }} />
      </Menu>
      <Portal>
        <Dialog visible={dialog === "create"} onDismiss={() => setDialog(null)} style={DIALOG_SURFACE_STYLE}>
          <Dialog.Title>{copy.create}</Dialog.Title><Dialog.Content><TextInput mode="outlined" label={copy.name} value={name} onChangeText={setName} autoFocus maxLength={300} /><GroupColorPicker value={color} onChange={setColor} />{error ? <Text style={{ color: theme.colors.error, marginTop: 8 }}>{error}</Text> : null}</Dialog.Content>
          <Dialog.Actions><Button onPress={() => setDialog(null)}>{copy.cancel}</Button><Button disabled={saving || !name.trim()} loading={saving} onPress={() => void create()}>{copy.save}</Button></Dialog.Actions>
        </Dialog>
        <Dialog visible={dialog === "manage"} onDismiss={() => setDialog(null)} style={DIALOG_SURFACE_STYLE}>
          <Dialog.Title>{copy.manage}</Dialog.Title><Dialog.ScrollArea style={{ maxHeight: 360, paddingHorizontal: 20 }}><ScrollView contentContainerStyle={{ paddingTop: 10 }}>
            {groups.length === 0 ? <Text style={{ color: theme.colors.onSurfaceVariant, marginBottom: 16 }}>{copy.empty}</Text> : groups.map((group) => <View key={group.id} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <TextInput mode="outlined" dense style={{ flex: 1 }} value={drafts[group.id] ?? group.name} onChangeText={(value) => setDrafts((current) => ({ ...current, [group.id]: value }))} accessibilityLabel={`${copy.rename}: ${group.name}`} />
                <IconButton icon="check" accessibilityLabel={`${copy.rename}: ${group.name}`} disabled={saving || !(drafts[group.id] ?? group.name).trim()} onPress={() => void rename(group)} />
                <IconButton icon="delete-outline" accessibilityLabel={`${copy.delete}: ${group.name}`} disabled={saving} onPress={() => setDeleteId(group.id)} />
              </View>
              <GroupColorPicker value={group.color} onChange={(nextColor) => void updateColor(group, nextColor)} size={22} />
            </View>)}
            {error ? <Text style={{ color: theme.colors.error }}>{error}</Text> : null}
          </ScrollView></Dialog.ScrollArea>
          <Dialog.Actions><Button onPress={() => setDialog(null)}>{copy.cancel}</Button><Button icon="plus" onPress={() => { setDialog("create"); setName(""); setColor(DEFAULT_GROUP_COLOR); }}>{copy.create}</Button></Dialog.Actions>
        </Dialog>
        <Dialog visible={Boolean(deleteId)} onDismiss={() => setDeleteId(null)} style={DIALOG_SURFACE_STYLE}><Dialog.Title>{copy.deleteTitle}</Dialog.Title><Dialog.Content><Text>{copy.deleteMessage}</Text></Dialog.Content><Dialog.Actions><Button onPress={() => setDeleteId(null)}>{copy.cancel}</Button><Button textColor={theme.colors.error} loading={saving} onPress={() => void remove()}>{copy.confirm}</Button></Dialog.Actions></Dialog>
      </Portal>
    </>
  );
}
