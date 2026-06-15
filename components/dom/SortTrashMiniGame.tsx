import React, { useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  buildSortTrashRound,
  TRASH_SORT_KINDS,
  type SortTrashPiece,
} from '../../features/dom/sortTrashMiniGame';
import { TRASH_ITEM_IMAGES } from '../../lib/dom/trashItemAssets';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import type { TrashId } from '../../lib/shared/types';

type Props = {
  t: LocaleStrings;
  questTitle: string;
  onComplete: () => void;
  onBack: () => void;
};

const BIN_STYLES: Record<TrashId, { border: string; bg: string }> = {
  plastic: { border: '#5aad6a', bg: 'rgba(90,173,106,0.12)' },
  glass: { border: '#7aa8e8', bg: 'rgba(120,168,232,0.12)' },
  paper: { border: '#d09050', bg: 'rgba(208,144,80,0.12)' },
  bio: { border: '#8ab896', bg: 'rgba(138,184,150,0.12)' },
};

function binLabel(t: LocaleStrings, kind: TrashId): string {
  if (kind === 'plastic') return t.trashBinPlastic;
  if (kind === 'glass') return t.trashBinGlass;
  if (kind === 'paper') return t.trashBinPaper;
  return t.trashBinBio;
}

export default function SortTrashMiniGame({ t, questTitle, onComplete, onBack }: Props) {
  const [pieces, setPieces] = useState<SortTrashPiece[]>(() => buildSortTrashRound());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [wrongHint, setWrongHint] = useState(false);
  const [finished, setFinished] = useState(false);

  const selectedPiece = useMemo(
    () => pieces.find((p) => p.id === selectedId) ?? null,
    [pieces, selectedId]
  );

  const onPressBin = (binKind: TrashId) => {
    if (finished || !selectedPiece) return;

    if (selectedPiece.kind !== binKind) {
      setWrongHint(true);
      return;
    }

    const next = pieces.filter((p) => p.id !== selectedPiece.id);
    setPieces(next);
    setSelectedId(null);
    setWrongHint(false);

    if (next.length === 0) {
      setFinished(true);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{questTitle}</Text>
      <Text style={styles.hint}>{t.sortTrashHint}</Text>

      <View style={styles.itemsRow}>
        {pieces.length === 0 ? (
          <Text style={styles.doneEmoji}>♻️</Text>
        ) : (
          pieces.map((piece) => {
            const active = piece.id === selectedId;
            return (
              <TouchableOpacity
                key={piece.id}
                style={[styles.itemChip, active && styles.itemChipActive]}
                onPress={() => {
                  setSelectedId((prev) => (prev === piece.id ? null : piece.id));
                  setWrongHint(false);
                }}
                activeOpacity={0.85}
              >
                <Image source={TRASH_ITEM_IMAGES[piece.kind]} style={styles.itemImage} />
              </TouchableOpacity>
            );
          })
        )}
      </View>

      {wrongHint ? <Text style={styles.wrongHint}>{t.sortTrashWrong}</Text> : null}

      <View style={styles.binsGrid}>
        {TRASH_SORT_KINDS.map((kind) => {
          const style = BIN_STYLES[kind];
          const highlight = selectedPiece != null;
          return (
            <TouchableOpacity
              key={kind}
              style={[
                styles.bin,
                { borderColor: style.border, backgroundColor: style.bg },
                highlight && styles.binReady,
              ]}
              onPress={() => onPressBin(kind)}
              activeOpacity={0.85}
              disabled={finished}
            >
              <Image source={TRASH_ITEM_IMAGES[kind]} style={styles.binIcon} />
              <Text style={styles.binLabel}>{binLabel(t, kind)}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {finished ? (
        <>
          <Text style={styles.completeText}>{t.sortTrashComplete}</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={onComplete}>
            <Text style={styles.primaryBtnText}>{t.done}</Text>
          </TouchableOpacity>
        </>
      ) : null}

      <TouchableOpacity style={styles.backBtn} onPress={onBack}>
        <Text style={styles.backBtnText}>{t.back}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    padding: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#e8f5ea',
    textAlign: 'center',
    marginBottom: 8,
  },
  hint: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.5)',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
    maxWidth: 320,
  },
  itemsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    minHeight: 88,
    marginBottom: 12,
  },
  itemChip: {
    width: 64,
    height: 64,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2a4a30',
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemChipActive: {
    borderColor: '#5aad6a',
    backgroundColor: 'rgba(90,173,106,0.18)',
  },
  itemImage: {
    width: 40,
    height: 40,
  },
  doneEmoji: {
    fontSize: 48,
    lineHeight: 72,
  },
  wrongHint: {
    fontSize: 12,
    color: '#e8c070',
    marginBottom: 10,
    textAlign: 'center',
  },
  binsGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    marginBottom: 16,
  },
  bin: {
    width: '47%',
    minWidth: 140,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
  },
  binReady: {
    opacity: 1,
  },
  binIcon: {
    width: 36,
    height: 36,
    marginBottom: 6,
  },
  binLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.75)',
    textAlign: 'center',
  },
  completeText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#8fd89a',
    marginBottom: 12,
    textAlign: 'center',
  },
  primaryBtn: {
    backgroundColor: '#2d6a3f',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 40,
    marginBottom: 8,
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  backBtn: {
    padding: 12,
    marginTop: 4,
  },
  backBtnText: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 14,
  },
});
