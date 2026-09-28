import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@clerk/expo';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { BubbleButton, Card, Field, Header, IconButton, Pill, Screen, styles } from '@/components/ui';
import { confirmAction } from '@/components/confirmAction';
import { useColors } from '@/hooks/useColors';
import { localDateKey } from '@/data/dateKeys';
import {
  addPhoto,
  createScrapbook,
  fetchPhoto,
  fetchScrapbook,
  removePhoto,
  removeScrapbook,
  reorderPhotos,
  updateScrapbook,
} from '@/lib/scrapbookApi';
import type { ScrapbookEntry, ScrapbookPhoto } from '@workspace/api-client-react';

type Draft = {
  title: string;
  category: string;
  triedOn: string;
  notes: string;
  rating: number | null;
  reaction: string;
  tryAgain: boolean | null;
  location: string;
  tags: string;
  projectTags: string[];
  learned: string;
};
type QueuedPhoto = { uri: string; base64: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; caption: string };
type AccountIdentity = { userId: string; generation: number };

const reactionOptions = ['Loved it', 'It was okay', 'Not for me'];
const reactionTagPrefix = 'scrapbook-reaction:';
const isProjectTag = (tag: string) => tag.startsWith('project:');
const isHiddenTag = (tag: string) => tag.startsWith(reactionTagPrefix) || isProjectTag(tag);
const emptyDraft: Draft = {
  title: '',
  category: '',
  triedOn: '',
  notes: '',
  rating: null,
  reaction: '',
  tryAgain: null,
  location: '',
  tags: '',
  projectTags: [],
  learned: '',
};

function draftFor(entry: ScrapbookEntry): Draft {
  return {
    title: entry.title,
    category: entry.category,
    triedOn: entry.triedOn,
    notes: entry.notes,
    rating: entry.rating,
    reaction: entry.tags.find(tag => tag.startsWith(reactionTagPrefix))?.slice(reactionTagPrefix.length) ?? '',
    tryAgain: entry.tryAgain,
    location: entry.location,
    tags: entry.tags.filter(tag => !isHiddenTag(tag)).join(', '),
    projectTags: entry.tags.filter(isProjectTag),
    learned: entry.learned,
  };
}

function decodedBase64Bytes(base64: string) {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

function messageFromError(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export default function Scrapbook() {
  if (!process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY) return <AccountConnectionUnavailable />;
  return <AccountScrapbook />;
}

function AccountConnectionUnavailable() {
  const colors = useColors();
  const router = useRouter();
  return <Screen><Header eyebrow="ACCOUNT-SYNCED & PRIVATE" title="Your little scrapbook." /><Card style={{ backgroundColor: colors.secondary, borderColor: colors.secondary }}><View style={[local.promptIcon, { backgroundColor: colors.card }]}><Ionicons name="lock-closed-outline" size={25} color={colors.primary} /></View><Text style={[local.sectionTitle, { color: colors.foreground }]}>Connect an account to keep this private</Text><Text style={{ color: colors.mutedForeground, lineHeight: 21, marginTop: 8 }}>Account sign-in is not configured in this build, so this scrapbook cannot load or save private entries yet. Nothing is stored locally or sent without an account.</Text><BubbleButton onPress={() => router.push('/sign-in' as never)} style={[local.primaryButton, { backgroundColor: colors.primary, marginTop: 16 }]}><Text style={{ color: colors.primaryForeground, fontWeight: '900' }}>Sign in</Text></BubbleButton><BubbleButton onPress={() => router.push('/sign-up' as never)} style={[local.secondaryButton, { backgroundColor: colors.card }]}><Text style={{ color: colors.primary, fontWeight: '800' }}>Create an account</Text></BubbleButton></Card></Screen>;
}

function AccountScrapbook() {
  const colors = useColors();
  const router = useRouter();
  const { getToken, isLoaded, isSignedIn, userId } = useAuth();
  // Clerk can return a new getToken function on render. Keep the latest one
  // without turning the scrapbook's loading effect into a request loop.
  const getTokenRef = useRef(getToken);
  getTokenRef.current = getToken;
  const params = useLocalSearchParams<{ entryId?: string | string[]; projectId?: string | string[]; projectTitle?: string | string[]; new?: string | string[] }>();
  const routeEntryId = Array.isArray(params.entryId) ? params.entryId[0] : params.entryId;
  const projectId = Array.isArray(params.projectId) ? params.projectId[0] : params.projectId;
  const projectTitle = Array.isArray(params.projectTitle) ? params.projectTitle[0] : params.projectTitle;
  const newParam = Array.isArray(params.new) ? params.new[0] : params.new;
  const openNewDraft = newParam === '1';
  const projectTag = projectId ? `project:${projectId}` : null;
  const authUserId = isLoaded && isSignedIn ? userId ?? null : null;
  const identityGenerationRef = useRef(0);
  const identityRef = useRef<AccountIdentity | null>(authUserId ? { userId: authUserId, generation: 0 } : null);
  const listRequestRef = useRef(0);
  const photoRequestRef = useRef(0);
  const saveRequestRef = useRef(0);
  const deleteRequestRef = useRef(0);
  const photoMutationRef = useRef(0);
  if (identityRef.current?.userId !== authUserId) {
    identityGenerationRef.current += 1;
    identityRef.current = authUserId
      ? { userId: authUserId, generation: identityGenerationRef.current }
      : null;
    listRequestRef.current += 1;
    photoRequestRef.current += 1;
    saveRequestRef.current += 1;
    deleteRequestRef.current += 1;
    photoMutationRef.current += 1;
  }
  const isCurrentIdentity = useCallback((identity: AccountIdentity) => (
    identityRef.current?.userId === identity.userId
    && identityRef.current.generation === identity.generation
  ), []);
  const [entries, setEntries] = useState<ScrapbookEntry[]>([]);
  const [entriesUserId, setEntriesUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draftIsNew, setDraftIsNew] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [photoData, setPhotoData] = useState<Record<string, string>>({});
  const [photoLoading, setPhotoLoading] = useState(false);
  const [queuedPhotos, setQueuedPhotos] = useState<QueuedPhoto[]>([]);
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  const pageTurn = useRef(new Animated.Value(1)).current;
  const pageTurnDirectionRef = useRef(1);

  const accountReady = Boolean(authUserId && entriesUserId === authUserId);
  const visibleEntries = accountReady ? entries : [];
  const selected = visibleEntries.find(entry => entry.id === selectedId) ?? null;
  const loadEntries = useCallback(async () => {
    const identity = identityRef.current;
    if (!identity || identity.userId !== authUserId) return;
    const request = ++listRequestRef.current;
    setLoading(true);
    setError('');
    try {
      const next = await fetchScrapbook(() => getTokenRef.current());
      if (!isCurrentIdentity(identity) || request !== listRequestRef.current) return;
      setEntries(next);
      setEntriesUserId(identity.userId);
      if (routeEntryId && next.some(entry => entry.id === routeEntryId)) {
        const routeEntry = next.find(entry => entry.id === routeEntryId)!;
        pageTurnDirectionRef.current = 1;
        setSelectedId(routeEntry.id);
        setDraft(draftFor(routeEntry));
        setEditing(true);
        setDraftIsNew(false);
      }
    } catch (loadError) {
      if (isCurrentIdentity(identity) && request === listRequestRef.current) {
        setEntriesUserId(identity.userId);
        setError(messageFromError(loadError));
      }
    } finally {
      if (isCurrentIdentity(identity) && request === listRequestRef.current) setLoading(false);
    }
  }, [authUserId, isCurrentIdentity, routeEntryId]);

  useLayoutEffect(() => {
    setEntries([]);
    setEntriesUserId(null);
    setSelectedId(null);
    setEditing(false);
    setDraftIsNew(false);
    setDraft(emptyDraft);
    setPhotoData({});
    setPhotoLoading(false);
    setQueuedPhotos([]);
    setError('');
    setQuery('');
    setCategoryFilter('All');
    setDateFrom('');
    setDateTo('');
    setSaving(false);
    setLoading(Boolean(authUserId));
  }, [authUserId]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!authUserId) return;
    void loadEntries();
  }, [authUserId, isLoaded, loadEntries]);

  useEffect(() => {
    if (!isLoaded || !authUserId || !openNewDraft) return;
    pageTurn.setValue(1);
    setSelectedId(null);
    setDraft({
      ...emptyDraft,
      title: projectId ? projectTitle?.trim() ?? '' : '',
      category: projectId ? 'Project' : '',
      triedOn: localDateKey(),
      projectTags: projectTag ? [projectTag] : [],
    });
    setDraftIsNew(true);
    setEditing(true);
    setQueuedPhotos([]);
    router.replace({
      pathname: '/scrapbook',
      params: projectId ? { projectId, projectTitle } : {},
    } as never);
  }, [authUserId, isLoaded, openNewDraft, pageTurn, projectId, projectTag, projectTitle, router]);

  useEffect(() => {
    if (!selected || !selected.photos.length) {
      setPhotoData({});
      return;
    }
    const identity = identityRef.current;
    if (!identity || !accountReady || identity.userId !== authUserId) return;
    let cancelled = false;
    const request = ++photoRequestRef.current;
    setPhotoLoading(true);
    Promise.all(selected.photos.map(async photo => {
      try {
        const result = await fetchPhoto(getToken, selected.id, photo.id);
        return [photo.id, `data:${result.mimeType};base64,${result.base64}`] as const;
      } catch (photoError) {
        if (!cancelled && isCurrentIdentity(identity) && request === photoRequestRef.current) setError(messageFromError(photoError));
        return null;
      }
    })).then(results => {
      if (!cancelled && isCurrentIdentity(identity) && request === photoRequestRef.current) {
        const loaded: Record<string, string> = {};
        results.forEach(item => { if (item) loaded[item[0]] = item[1]; });
        setPhotoData(loaded);
      }
    }).finally(() => {
      if (!cancelled && isCurrentIdentity(identity) && request === photoRequestRef.current) setPhotoLoading(false);
    });
    return () => { cancelled = true; };
  }, [accountReady, authUserId, getToken, isCurrentIdentity, selected?.id, selected?.photos]);

  const scopedEntries = useMemo(
    () => projectTag ? visibleEntries.filter(entry => entry.tags.includes(projectTag)) : visibleEntries,
    [visibleEntries, projectTag],
  );
  const categories = useMemo(() => ['All', ...Array.from(new Set(scopedEntries.map(entry => entry.category).filter(Boolean))).sort()], [scopedEntries]);
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return scopedEntries.filter(entry => {
      const visibleTags = entry.tags.filter(tag => !isHiddenTag(tag));
      const textMatches = !normalized || [entry.title, entry.category, entry.notes, entry.learned, entry.location, ...visibleTags].join(' ').toLowerCase().includes(normalized);
      return textMatches
        && (categoryFilter === 'All' || entry.category === categoryFilter)
        && (!dateFrom || entry.triedOn >= dateFrom)
        && (!dateTo || entry.triedOn <= dateTo);
    }).sort((a, b) => b.triedOn.localeCompare(a.triedOn) || b.createdAt.localeCompare(a.createdAt));
  }, [scopedEntries, query, categoryFilter, dateFrom, dateTo]);
  const pageIndex = selected ? filtered.findIndex(entry => entry.id === selected.id) : -1;
  const recentEntries = useMemo(() => [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4), [filtered]);
  const groupedEntries = useMemo(() => filtered.reduce<Record<string, ScrapbookEntry[]>>((groups, entry) => {
    (groups[entry.category || 'Little discoveries'] ??= []).push(entry);
    return groups;
  }, {}), [filtered]);
  const turnDirection = pageTurnDirectionRef.current;
  const pageRotation = pageTurn.interpolate({
    inputRange: [0, 1],
    outputRange: [turnDirection > 0 ? '72deg' : '-72deg', '0deg'],
  });
  const pageOpacity = pageTurn.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });
  const pageTranslate = pageTurn.interpolate({
    inputRange: [0, 1],
    outputRange: [turnDirection > 0 ? 24 : -24, 0],
  });

  useLayoutEffect(() => {
    if (!selected || !accountReady) return;
    const identity = identityRef.current;
    if (!identity || identity.userId !== authUserId) return;
    pageTurn.setValue(0);
    const animation = Animated.timing(pageTurn, {
      toValue: 1,
      duration: 320,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [accountReady, authUserId, pageTurn, selected?.id]);

  const selectEntry = (entry: ScrapbookEntry, direction = 1) => {
    pageTurnDirectionRef.current = direction;
    setSelectedId(entry.id);
    setDraft(draftFor(entry));
    setDraftIsNew(false);
    setEditing(false);
    setQueuedPhotos([]);
    setPhotoData({});
  };

  const turnToPage = (direction: -1 | 1) => {
    if (editing || saving || !filtered.length) return;
    const nextIndex = pageIndex < 0
      ? (direction > 0 ? 0 : filtered.length - 1)
      : pageIndex + direction;
    const nextEntry = filtered[nextIndex];
    if (!nextEntry) return;
    listRequestRef.current += 1;
    selectEntry(nextEntry, direction);
  };

  const saveDraft = async () => {
    if ((!selected && !draftIsNew) || !draft.title.trim() || !draft.category.trim() || !draft.triedOn.trim()) {
      setError('Add a title, category, and date before saving.');
      return;
    }
    const identity = identityRef.current;
    if (!identity || !accountReady || identity.userId !== authUserId) return;
    const request = ++saveRequestRef.current;
    listRequestRef.current += 1;
    const tags = [...draft.tags.split(',').map(tag => tag.trim()).filter(Boolean), ...draft.projectTags];
    if (draft.reaction) tags.push(`${reactionTagPrefix}${draft.reaction}`);
    setSaving(true);
    setError('');
    try {
      const input = {
        title: draft.title.trim(),
        category: draft.category.trim(),
        triedOn: draft.triedOn.trim(),
        notes: draft.notes.trim(),
        rating: draft.rating,
        location: draft.location.trim(),
        tags,
        learned: draft.learned.trim(),
        tryAgain: draft.tryAgain,
      };
      const saved = draftIsNew
        ? await createScrapbook(getToken, input)
        : await updateScrapbook(getToken, selected!.id, input);
      if (!isCurrentIdentity(identity) || request !== saveRequestRef.current) return;
      listRequestRef.current += 1;
      setEntries(current => draftIsNew
        ? [saved, ...current]
        : current.map(entry => entry.id === saved.id ? saved : entry));
      setEntriesUserId(identity.userId);
      setSelectedId(saved.id);
      setDraftIsNew(false);
      setDraft(draftFor(saved));
      setEditing(false);
    } catch (saveError) {
      if (isCurrentIdentity(identity) && request === saveRequestRef.current) setError(messageFromError(saveError));
    } finally {
      if (isCurrentIdentity(identity) && request === saveRequestRef.current) setSaving(false);
    }
  };

  const startNewEntry = (forProject = false) => {
    if (saving) return;
    saveRequestRef.current += 1;
    listRequestRef.current += 1;
    pageTurn.setValue(1);
    setError('');
    setSelectedId(null);
    setPhotoData({});
    setQueuedPhotos([]);
    setDraft({
      ...emptyDraft,
      title: forProject ? projectTitle?.trim() ?? '' : '',
      category: forProject ? 'Project' : '',
      triedOn: localDateKey(),
      projectTags: forProject && projectTag ? [projectTag] : [],
    });
    setDraftIsNew(true);
    setEditing(true);
  };

  const deleteEntry = (entry: ScrapbookEntry) => {
    const identity = identityRef.current;
    if (!identity || !accountReady || identity.userId !== authUserId) return;
    confirmAction('Delete this memory?', 'This entry and its private photos will be permanently removed.', async () => {
      if (!isCurrentIdentity(identity)) return;
      const request = ++deleteRequestRef.current;
      listRequestRef.current += 1;
      setSaving(true);
      try {
        await removeScrapbook(getToken, entry.id);
        if (!isCurrentIdentity(identity) || request !== deleteRequestRef.current) return;
        listRequestRef.current += 1;
        setEntries(current => current.filter(item => item.id !== entry.id));
        if (selectedId === entry.id) {
          setSelectedId(null);
          setEditing(false);
          setDraftIsNew(false);
          setDraft(emptyDraft);
        }
      } catch (deleteError) {
        if (isCurrentIdentity(identity) && request === deleteRequestRef.current) setError(messageFromError(deleteError));
      } finally {
        if (isCurrentIdentity(identity) && request === deleteRequestRef.current) setSaving(false);
      }
    });
  };

  const choosePhotos = async () => {
    const identity = identityRef.current;
    const entryId = selectedId;
    if (!identity || !entryId || !accountReady || identity.userId !== authUserId) return;
    setError('');
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!isCurrentIdentity(identity) || selectedIdRef.current !== entryId) return;
    if (!permission.granted) {
      setError('Allow photo library access to add pictures to your private scrapbook.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      base64: true,
      quality: 0.9,
    });
    if (!isCurrentIdentity(identity) || selectedIdRef.current !== entryId) return;
    if (result.canceled) return;
    const photos: QueuedPhoto[] = [];
    for (const asset of result.assets) {
      if (!asset.base64) {
        setError('A selected photo could not be read. Choose it again and try once more.');
        continue;
      }
      if (decodedBase64Bytes(asset.base64) > 3 * 1024 * 1024) {
        setError('Each scrapbook photo must be 3 MB or smaller. Choose a smaller image.');
        continue;
      }
      const mimeType = asset.mimeType?.toLowerCase();
      if (mimeType !== 'image/jpeg' && mimeType !== 'image/png' && mimeType !== 'image/webp') {
        setError('Choose a JPEG, PNG, or WebP photo for your scrapbook.');
        continue;
      }
      photos.push({ uri: asset.uri, base64: asset.base64, mimeType, caption: '' });
    }
    if (isCurrentIdentity(identity) && selectedIdRef.current === entryId) setQueuedPhotos(photos);
  };

  const uploadQueuedPhoto = async (index: number) => {
    if (!selected) return;
    const identity = identityRef.current;
    if (!identity || !accountReady || identity.userId !== authUserId) return;
    const selectedEntryId = selected.id;
    const photo = queuedPhotos[index];
    if (!photo) return;
    const request = ++photoMutationRef.current;
    listRequestRef.current += 1;
    setSaving(true);
    setError('');
    try {
      await addPhoto(getToken, selectedEntryId, { base64: photo.base64, mimeType: photo.mimeType, caption: photo.caption.trim() || undefined });
      if (!isCurrentIdentity(identity) || request !== photoMutationRef.current) return;
      const listRequest = ++listRequestRef.current;
      const next = await fetchScrapbook(getToken);
      if (!isCurrentIdentity(identity) || request !== photoMutationRef.current || listRequest !== listRequestRef.current) return;
      setEntries(next);
      setEntriesUserId(identity.userId);
      if (selectedIdRef.current === selectedEntryId) {
        setQueuedPhotos(current => current.filter(item => item !== photo));
      }
    } catch (uploadError) {
      if (isCurrentIdentity(identity) && request === photoMutationRef.current) setError(messageFromError(uploadError));
    } finally {
      if (isCurrentIdentity(identity) && request === photoMutationRef.current) setSaving(false);
    }
  };

  const removeEntryPhoto = (photo: ScrapbookPhoto) => {
    if (!selected) return;
    const identity = identityRef.current;
    const entryId = selected.id;
    if (!identity || !accountReady || identity.userId !== authUserId) return;
    confirmAction('Remove this photo?', 'The private photo will be permanently deleted.', async () => {
      if (!isCurrentIdentity(identity)) return;
      const request = ++photoMutationRef.current;
      listRequestRef.current += 1;
      setSaving(true);
      try {
        await removePhoto(getToken, entryId, photo.id);
        if (!isCurrentIdentity(identity) || request !== photoMutationRef.current) return;
        const listRequest = ++listRequestRef.current;
        const next = await fetchScrapbook(getToken);
        if (!isCurrentIdentity(identity) || request !== photoMutationRef.current || listRequest !== listRequestRef.current) return;
        setEntries(next);
        setEntriesUserId(identity.userId);
        setPhotoData(current => { const updated = { ...current }; delete updated[photo.id]; return updated; });
      } catch (photoError) {
        if (isCurrentIdentity(identity) && request === photoMutationRef.current) setError(messageFromError(photoError));
      } finally {
        if (isCurrentIdentity(identity) && request === photoMutationRef.current) setSaving(false);
      }
    });
  };

  const movePhoto = async (index: number, direction: -1 | 1) => {
    if (!selected) return;
    const identity = identityRef.current;
    const entryId = selected.id;
    if (!identity || !accountReady || identity.userId !== authUserId) return;
    const photos = [...selected.photos];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= photos.length) return;
    [photos[index], photos[targetIndex]] = [photos[targetIndex], photos[index]];
    const request = ++photoMutationRef.current;
    listRequestRef.current += 1;
    setSaving(true);
    try {
      await reorderPhotos(getToken, entryId, photos.map(photo => photo.id));
      if (!isCurrentIdentity(identity) || request !== photoMutationRef.current) return;
      listRequestRef.current += 1;
      setEntries(current => current.map(entry => entry.id === entryId ? { ...entry, photos } : entry));
    } catch (orderError) {
      if (isCurrentIdentity(identity) && request === photoMutationRef.current) setError(messageFromError(orderError));
    } finally {
      if (isCurrentIdentity(identity) && request === photoMutationRef.current) setSaving(false);
    }
  };

  if (!isLoaded || (authUserId && (!accountReady || loading))) {
    return <Screen><Header eyebrow="YOUR PRIVATE PAGES" title="A scrapbook of trying." /><Card><Text style={{ color: colors.mutedForeground }}>Opening your account scrapbook…</Text></Card></Screen>;
  }

  if (!isSignedIn) {
    return <Screen><Header eyebrow="ACCOUNT-SYNCED & PRIVATE" title="Your little scrapbook." /><Card style={{ backgroundColor: colors.secondary, borderColor: colors.secondary }}><View style={[local.promptIcon, { backgroundColor: colors.card }]}><Ionicons name="lock-closed-outline" size={25} color={colors.primary} /></View><Text style={[local.sectionTitle, { color: colors.foreground }]}>Sign in to open your private scrapbook</Text><Text style={{ color: colors.mutedForeground, lineHeight: 21, marginTop: 8 }}>Your entries and photos belong to your account and stay private. Sign in to sync them across your devices. Nothing is saved here until your account is connected.</Text><BubbleButton onPress={() => router.push('/sign-in' as never)} style={[local.primaryButton, { backgroundColor: colors.primary, marginTop: 16 }]}><Text style={{ color: colors.primaryForeground, fontWeight: '900' }}>Sign in</Text></BubbleButton><BubbleButton onPress={() => router.push('/sign-up' as never)} style={[local.secondaryButton, { backgroundColor: colors.card }]}><Text style={{ color: colors.primary, fontWeight: '800' }}>Create an account</Text></BubbleButton></Card></Screen>;
  }

  return <Screen>
    <Header eyebrow="ACCOUNT-SYNCED · PRIVATE" title={selected || draftIsNew ? 'One little memory.' : projectId ? projectTitle || 'Project memories' : 'A scrapbook of trying.'} action={selected || draftIsNew ? (editing ? undefined : 'Back') : projectId ? 'All pages' : undefined} onAction={selected || draftIsNew ? () => { if (saving || editing) return; saveRequestRef.current += 1; listRequestRef.current += 1; setSelectedId(null); setDraft(emptyDraft); setDraftIsNew(false); setEditing(false); setQueuedPhotos([]); setPhotoData({}); } : projectId ? () => router.replace('/scrapbook' as never) : undefined} />
    {error ? <Card style={{ backgroundColor: colors.accent, borderColor: colors.border }}><View style={styles.row}><Ionicons name="alert-circle-outline" size={20} color={colors.primary} /><Text accessibilityRole="alert" style={{ color: colors.foreground, marginLeft: 8, flex: 1 }}>{error}</Text><IconButton name="close" onPress={() => setError('')} /></View></Card> : null}
     {selected || draftIsNew ? <Animated.View style={[local.pageTurn, { opacity: pageOpacity, transform: [{ perspective: 1000 }, { rotateY: pageRotation }, { translateX: pageTranslate }] }]}>
      <View style={[local.bookStrip, { backgroundColor: colors.secondary, borderColor: colors.border }]}><View style={[local.bookIcon, { backgroundColor: colors.card }]}><Ionicons name="book-outline" size={24} color={colors.primary} /></View><View style={{ flex: 1 }}><Text style={{ color: colors.foreground, fontWeight: '900' }}>{selected?.category || draft.category || 'New page'}</Text><Text style={{ color: colors.mutedForeground, marginTop: 3 }}>{selected ? `${selected.triedOn} · ${selected.photos.length} ${selected.photos.length === 1 ? 'photo' : 'photos'}` : draft.triedOn || 'Not saved yet'}</Text></View>{selected ? <IconButton name="trash-outline" color={colors.mutedForeground} onPress={() => deleteEntry(selected)} /> : null}</View>
       {selected ? <View>
         <View style={[local.pageNavigation, { borderColor: colors.border }]}>
           <BubbleButton disabled={editing || saving || pageIndex <= 0} onPress={() => turnToPage(-1)} accessibilityLabel="Previous page" style={[local.pageButton, { backgroundColor: editing || saving || pageIndex <= 0 ? colors.secondary : colors.primary }]}><Text style={{ color: editing || saving || pageIndex <= 0 ? colors.mutedForeground : colors.primaryForeground, fontWeight: '900' }}>Previous page</Text></BubbleButton>
           <Text accessibilityRole="text" style={{ color: colors.foreground, fontWeight: '800', minWidth: 72, textAlign: 'center' }}>Page {pageIndex >= 0 ? pageIndex + 1 : '—'} of {filtered.length}</Text>
           <BubbleButton disabled={editing || saving || !filtered.length || (pageIndex >= 0 && pageIndex >= filtered.length - 1)} onPress={() => turnToPage(1)} accessibilityLabel="Next page" style={[local.pageButton, { backgroundColor: editing || saving || !filtered.length || (pageIndex >= 0 && pageIndex >= filtered.length - 1) ? colors.secondary : colors.primary }]}><Text style={{ color: editing || saving || !filtered.length || (pageIndex >= 0 && pageIndex >= filtered.length - 1) ? colors.mutedForeground : colors.primaryForeground, fontWeight: '900' }}>Next page</Text></BubbleButton>
         </View>
         {editing || saving ? <Text style={{ color: colors.mutedForeground, marginTop: -3, marginBottom: 10 }}>{editing ? 'Save or cancel your edits before turning pages.' : 'Wait for the current change to finish before turning pages.'}</Text> : null}
       </View> : null}
      <Card>
        <View style={styles.row}><Text style={[local.sectionTitle, { color: colors.foreground, flex: 1 }]}>{editing ? (draftIsNew ? 'New scrapbook page' : 'Edit your memory') : selected?.title}</Text>{!editing ? <IconButton name="create-outline" onPress={() => setEditing(true)} accessibilityLabel="Edit scrapbook entry" /> : null}</View>
        {editing ? <>
          <Field value={draft.title} onChangeText={title => setDraft(current => ({ ...current, title }))} placeholder="What did you try?" />
          <Field value={draft.category} onChangeText={category => setDraft(current => ({ ...current, category }))} placeholder="Hobby or category" />
          <Field value={draft.triedOn} onChangeText={triedOn => setDraft(current => ({ ...current, triedOn }))} placeholder="Date tried (YYYY-MM-DD)" />
          <Field value={draft.location} onChangeText={location => setDraft(current => ({ ...current, location }))} placeholder="Where did you try it?" />
          <Text style={[local.fieldLabel, { color: colors.mutedForeground }]}>Your rating</Text>
          <View style={local.optionRow}>{[1, 2, 3, 4, 5].map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={`Rate ${value} out of 5`} onPress={() => setDraft(current => ({ ...current, rating: current.rating === value ? null : value }))} style={local.starButton}><Ionicons name={(draft.rating ?? 0) >= value ? 'star' : 'star-outline'} size={23} color={colors.primary} /></Pressable>)}</View>
          <Text style={[local.fieldLabel, { color: colors.mutedForeground }]}>How did it feel?</Text>
          <View style={local.optionRow}>{reactionOptions.map(reaction => <BubbleButton key={reaction} onPress={() => setDraft(current => ({ ...current, reaction: current.reaction === reaction ? '' : reaction }))} style={[local.option, { backgroundColor: draft.reaction === reaction ? colors.accent : colors.secondary }]}><Text style={{ color: colors.foreground, fontSize: 12, fontWeight: '800' }}>{reaction}</Text></BubbleButton>)}</View>
          <Text style={[local.fieldLabel, { color: colors.mutedForeground }]}>Would you try it again?</Text>
          <View style={local.optionRow}>{[{ label: 'Yes', value: true }, { label: 'Not sure', value: null }, { label: 'No', value: false }].map(option => <BubbleButton key={option.label} onPress={() => setDraft(current => ({ ...current, tryAgain: current.tryAgain === option.value ? null : option.value }))} style={[local.option, { backgroundColor: draft.tryAgain === option.value ? colors.accent : colors.secondary }]}><Text style={{ color: colors.foreground, fontSize: 12, fontWeight: '800' }}>{option.label}</Text></BubbleButton>)}</View>
          <Field value={draft.tags} onChangeText={tags => setDraft(current => ({ ...current, tags }))} placeholder="Tags, separated by commas" />
          <Field value={draft.notes} onChangeText={notes => setDraft(current => ({ ...current, notes }))} placeholder="A few notes about the experience…" multiline />
          <Field value={draft.learned} onChangeText={learned => setDraft(current => ({ ...current, learned }))} placeholder="What did you learn?" multiline />
          <View style={local.actionRow}><BubbleButton disabled={saving} onPress={() => void saveDraft()} style={[local.primaryButton, { backgroundColor: colors.primary, opacity: saving ? 0.6 : 1 }]}><Text style={{ color: colors.primaryForeground, fontWeight: '900' }}>{saving ? 'Saving…' : 'Save'}</Text></BubbleButton><BubbleButton disabled={saving} onPress={() => { if (draftIsNew) { setSelectedId(null); setDraftIsNew(false); setDraft(emptyDraft); setQueuedPhotos([]); } else if (selected) setDraft(draftFor(selected)); setEditing(false); }} style={[local.secondaryButton, { backgroundColor: colors.secondary }]}><Text style={{ color: colors.foreground, fontWeight: '800' }}>Cancel</Text></BubbleButton></View>
        </> : <>
          {selected ? <><Text style={{ color: colors.mutedForeground, lineHeight: 21, marginTop: 8 }}>{selected.triedOn}{selected.location ? ` · ${selected.location}` : ''}</Text><Text style={{ color: colors.foreground, lineHeight: 21, marginTop: 14 }}>{selected.notes || 'A new page, ready for a few details about the experience.'}</Text>{selected.learned ? <Text style={{ color: colors.foreground, lineHeight: 21, marginTop: 12 }}>What I learned · {selected.learned}</Text> : null}<View style={[local.optionRow, { marginTop: 12 }]}>{selected.rating ? <Pill>{`${'★'.repeat(selected.rating)}${'☆'.repeat(5 - selected.rating)}`}</Pill> : null}{selected.tryAgain !== null ? <Pill>{selected.tryAgain ? 'Try again' : 'Not again'}</Pill> : null}{selected.tags.filter(tag => !isHiddenTag(tag)).map(tag => <Pill key={tag}>{tag}</Pill>)}</View>{selected.tags.find(tag => tag.startsWith(reactionTagPrefix)) ? <Text style={{ color: colors.mutedForeground, marginTop: 9 }}>Feeling · {selected.tags.find(tag => tag.startsWith(reactionTagPrefix))?.slice(reactionTagPrefix.length)}</Text> : null}</> : null}
        </>}
      </Card>
      {selected ? <Card style={{ backgroundColor: colors.accent, borderColor: colors.accent }}>
        <View style={styles.row}><View style={{ flex: 1 }}><Text style={[local.sectionTitle, { color: colors.foreground }]}>Photos & little details</Text><Text style={{ color: colors.mutedForeground, marginTop: 4 }}>Photos stay private to your account · up to 3 MB each</Text></View><BubbleButton disabled={saving} onPress={() => void choosePhotos()} accessibilityLabel="Choose scrapbook photos"><Ionicons name="add-circle-outline" size={29} color={colors.primary} /></BubbleButton></View>
        {queuedPhotos.map((photo, index) => <View key={`${photo.uri}-${index}`} style={[local.queuedPhoto, { borderColor: colors.border }]}><Image source={{ uri: `data:${photo.mimeType};base64,${photo.base64}` }} style={local.photoImage} /><View style={{ flex: 1 }}><Field value={photo.caption} onChangeText={caption => setQueuedPhotos(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, caption } : item))} placeholder="Photo caption (optional)" /><BubbleButton disabled={saving} onPress={() => void uploadQueuedPhoto(index)} style={[local.uploadButton, { backgroundColor: colors.primary }]}><Text style={{ color: colors.primaryForeground, fontWeight: '800' }}>{saving ? 'Uploading…' : 'Add this photo'}</Text></BubbleButton></View></View>)}
        {photoLoading ? <Text style={{ color: colors.mutedForeground, marginTop: 12 }}>Opening private photos…</Text> : null}
        {selected.photos.map((photo, index) => <View key={photo.id} style={[local.savedPhoto, { borderColor: colors.border }]}><View style={local.photoStage}>{photoData[photo.id] ? <Image source={{ uri: photoData[photo.id] }} style={local.photoImage} /> : <View style={[local.photoImage, local.photoPlaceholder, { backgroundColor: colors.secondary }]}><Ionicons name="image-outline" size={26} color={colors.primary} /></View>}{index === 0 ? <View style={[local.coverBadge, { backgroundColor: colors.card }]}><Text style={{ color: colors.primary, fontWeight: '900', fontSize: 11 }}>COVER</Text></View> : null}</View><View style={{ flex: 1 }}><Text style={{ color: colors.foreground, fontWeight: '700' }}>{photo.caption || 'A moment from the day'}</Text><View style={local.photoActions}><IconButton name="chevron-back" size={18} disabled={index === 0 || saving} onPress={() => void movePhoto(index, -1)} accessibilityLabel="Move photo left" /><IconButton name="chevron-forward" size={18} disabled={index === selected.photos.length - 1 || saving} onPress={() => void movePhoto(index, 1)} accessibilityLabel="Move photo right" /><IconButton name="trash-outline" size={19} color={colors.mutedForeground} onPress={() => removeEntryPhoto(photo)} accessibilityLabel="Delete photo" /></View></View></View>)}
        {!selected.photos.length && !queuedPhotos.length ? <Text style={{ color: colors.mutedForeground, marginTop: 14 }}>This page is waiting for its first photo.</Text> : null}
      </Card> : <Card><Text style={{ color: colors.mutedForeground, lineHeight: 20 }}>Save this page before adding photos. Your unsaved draft stays only on this screen.</Text></Card>}
     </Animated.View> : <>
      <Card style={{ backgroundColor: colors.secondary, borderColor: colors.secondary }}>
        <View style={styles.row}><View style={[local.bookIcon, { backgroundColor: colors.card }]}><Ionicons name={projectId ? 'briefcase-outline' : 'albums-outline'} size={23} color={colors.primary} /></View><View style={{ flex: 1, marginLeft: 12 }}><Text style={{ color: colors.foreground, fontWeight: '900' }}>{projectId ? `${scopedEntries.length} ${scopedEntries.length === 1 ? 'project memory' : 'project memories'}` : `${visibleEntries.length} ${visibleEntries.length === 1 ? 'memory' : 'memories'} collected`}</Text><Text style={{ color: colors.mutedForeground, marginTop: 3 }}>{projectId ? 'Keep this project’s moments together in your private scrapbook.' : 'A real account scrapbook of the things you’ve tried.'}</Text></View></View>
        <BubbleButton disabled={saving} onPress={() => startNewEntry(Boolean(projectId))} style={[local.primaryButton, { backgroundColor: colors.primary, marginTop: 15, opacity: saving ? 0.6 : 1 }]}><Ionicons name="add" size={19} color={colors.primaryForeground} /><Text style={{ color: colors.primaryForeground, fontWeight: '900', marginLeft: 7 }}>{projectId ? 'Add project memory' : 'Add a scrapbook page'}</Text></BubbleButton>
        {projectId ? <BubbleButton onPress={() => router.replace('/scrapbook' as never)} style={[local.secondaryButton, { backgroundColor: colors.card }]}><Text style={{ color: colors.primary, fontWeight: '800' }}>Return to all scrapbook pages</Text></BubbleButton> : null}
      </Card>
      <Field value={query} onChangeText={setQuery} placeholder="Search your scrapbook" />
      <View style={local.optionRow}>{categories.map(category => <BubbleButton key={category} onPress={() => setCategoryFilter(category)} style={[local.option, { backgroundColor: categoryFilter === category ? colors.primary : colors.secondary }]}><Text style={{ color: categoryFilter === category ? colors.primaryForeground : colors.secondaryForeground, fontSize: 12, fontWeight: '800' }}>{category}</Text></BubbleButton>)}</View>
      <View style={local.dateFilters}><View style={{ flex: 1 }}><Field value={dateFrom} onChangeText={setDateFrom} placeholder="From date YYYY-MM-DD" /></View><View style={{ flex: 1 }}><Field value={dateTo} onChangeText={setDateTo} placeholder="To date YYYY-MM-DD" /></View></View>
      {scopedEntries.length > 0 && recentEntries.length ? <><Text style={[local.sectionTitle, { color: colors.foreground, marginTop: 14, marginBottom: 9 }]}>Recently added</Text><View style={local.recentRow}>{recentEntries.map(entry => <BubbleButton key={entry.id} onPress={() => { if (saving) return; listRequestRef.current += 1; selectEntry(entry); }} style={[local.recentCard, { backgroundColor: colors.card, borderColor: colors.border }]}><Ionicons name="bookmark-outline" size={19} color={colors.primary} /><Text numberOfLines={2} style={{ color: colors.foreground, fontWeight: '800', marginTop: 8 }}>{entry.title}</Text><Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 4 }}>{entry.triedOn}</Text></BubbleButton>)}</View></> : null}
      {loading ? <Card><Text style={{ color: colors.mutedForeground }}>Loading your private pages…</Text></Card> : scopedEntries.length === 0 ? <Card style={{ alignItems: 'center' }}><Ionicons name={projectId ? 'briefcase-outline' : 'book-outline'} size={32} color={colors.primary} /><Text style={[local.sectionTitle, { color: colors.foreground, marginTop: 10 }]}>{projectId ? 'No memories for this project yet' : 'A fresh scrapbook page'}</Text><Text style={{ color: colors.mutedForeground, textAlign: 'center', lineHeight: 21, marginTop: 5 }}>{projectId ? 'Add a project memory to keep its progress and small wins together.' : 'When you try something, save it here with photos, notes, and what you learned.'}</Text></Card> : filtered.length === 0 ? <Card><Text style={{ color: colors.mutedForeground }}>No pages match these filters. Try a different search or date range.</Text><BubbleButton onPress={() => { setQuery(''); setCategoryFilter('All'); setDateFrom(''); setDateTo(''); }} style={{ paddingTop: 12 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Clear filters</Text></BubbleButton></Card> : Object.entries(groupedEntries).map(([category, items]) => <View key={category}><Text style={[local.sectionTitle, { color: colors.foreground, marginTop: 14, marginBottom: 9 }]}>{category} · {items.length}</Text>{items.map(entry => <Card key={entry.id} onPress={() => { if (saving) return; listRequestRef.current += 1; selectEntry(entry); }}><View style={styles.row}><View style={[local.entryIcon, { backgroundColor: colors.secondary }]}><Ionicons name="sparkles-outline" size={22} color={colors.primary} /></View><View style={{ flex: 1, marginLeft: 12 }}><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{entry.triedOn}</Text><Text style={[local.entryTitle, { color: colors.foreground }]}>{entry.title}</Text><Text numberOfLines={2} style={{ color: colors.mutedForeground, lineHeight: 19 }}>{entry.notes || 'Add notes, photos, and what you learned.'}</Text></View><Ionicons name="chevron-forward" size={19} color={colors.mutedForeground} /></View><View style={[local.optionRow, { marginTop: 10 }]}><Pill>{entry.photos.length} {entry.photos.length === 1 ? 'photo' : 'photos'}</Pill>{entry.rating ? <Pill>{`${'★'.repeat(entry.rating)}${'☆'.repeat(5 - entry.rating)}`}</Pill> : null}{entry.tags.filter(tag => !isHiddenTag(tag)).slice(0, 3).map(tag => <Pill key={tag}>{tag}</Pill>)}</View></Card>)}</View>)}
    </>}
  </Screen>;
}

const local = StyleSheet.create({
  promptIcon: { width: 48, height: 48, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  bookStrip: { borderWidth: 1, borderRadius: 19, padding: 12, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  pageTurn: { width: '100%' },
  pageNavigation: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 7, marginBottom: 12 },
  pageButton: { flex: 1, minHeight: 46, paddingHorizontal: 5, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  bookIcon: { width: 43, height: 43, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 19, lineHeight: 25, fontWeight: '900' },
  fieldLabel: { fontWeight: '800', fontSize: 12, marginBottom: 7, marginTop: 2 },
  optionRow: { flexDirection: 'row', gap: 7, flexWrap: 'wrap', marginBottom: 12 },
  option: { borderRadius: 14, paddingHorizontal: 11, paddingVertical: 9 },
  starButton: { padding: 3, minWidth: 35, alignItems: 'center' },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 4 },
  primaryButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 15, padding: 13 },
  secondaryButton: { alignSelf: 'flex-start', borderRadius: 15, padding: 13, marginTop: 14 },
  queuedPhoto: { flexDirection: 'row', alignItems: 'center', gap: 11, borderWidth: 1, borderRadius: 16, padding: 9, marginTop: 13 },
  savedPhoto: { flexDirection: 'row', alignItems: 'center', gap: 11, borderWidth: 1, borderRadius: 16, padding: 9, marginTop: 13 },
  photoStage: { position: 'relative' },
  photoImage: { height: 82, width: 82, borderRadius: 12, resizeMode: 'cover' },
  photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  coverBadge: { position: 'absolute', left: 5, bottom: 5, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 3 },
  photoActions: { flexDirection: 'row', alignItems: 'center', marginTop: 4, marginLeft: -10 },
  uploadButton: { alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, marginTop: 1 },
  dateFilters: { flexDirection: 'row', gap: 8, marginTop: 6 },
  recentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  recentCard: { borderWidth: 1, borderRadius: 16, padding: 11, width: '48%', minHeight: 105 },
  entryIcon: { width: 43, height: 43, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  entryTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 17, fontWeight: '800', marginVertical: 3 },
});