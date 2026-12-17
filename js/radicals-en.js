/* radicals-en.js — English names of the 214 Kangxi radicals (standard names), indexed by radical number (1-214),
 * and helpers that make Radicals / Characters pages show English instead of Vietnamese / Sino-Vietnamese data.
 * Loaded before app.js. */
(function () {
  'use strict';
  const NAMES = [
    'one', 'line', 'dot', 'slash', 'second', 'hook', 'two', 'lid', 'person', 'legs',
    'enter', 'eight', 'down box', 'cover', 'ice', 'table', 'open box', 'knife', 'power', 'wrap',
    'spoon', 'right open box', 'hiding enclosure', 'ten', 'divination', 'seal', 'cliff', 'private', 'again', 'mouth',
    'enclosure', 'earth', 'scholar', 'go', 'go slowly', 'evening', 'big', 'woman', 'child', 'roof',
    'inch', 'small', 'lame', 'corpse', 'sprout', 'mountain', 'river', 'work', 'oneself', 'turban',
    'dry', 'short thread', 'dotted cliff', 'long stride', 'two hands', 'shoot', 'bow', 'snout', 'bristle', 'step',
    'heart', 'spear', 'door', 'hand', 'branch', 'rap', 'script', 'dipper', 'axe', 'square',
    'not', 'sun', 'say', 'moon', 'tree', 'lack', 'stop', 'death', 'weapon', 'do not',
    'compare', 'fur', 'clan', 'steam', 'water', 'fire', 'claw', 'father', 'double X', 'half tree trunk',
    'slice', 'fang', 'cow', 'dog', 'profound', 'jade', 'melon', 'tile', 'sweet', 'life',
    'use', 'field', 'bolt of cloth', 'sickness', 'dotted tent', 'white', 'skin', 'dish', 'eye', 'spear',
    'arrow', 'stone', 'spirit', 'track', 'grain', 'cave', 'stand', 'bamboo', 'rice', 'silk',
    'jar', 'net', 'sheep', 'feather', 'old', 'and', 'plow', 'ear', 'brush', 'meat',
    'minister', 'self', 'arrive', 'mortar', 'tongue', 'oppose', 'boat', 'stopping', 'color', 'grass',
    'tiger', 'insect', 'blood', 'walk enclosure', 'clothes', 'west', 'see', 'horn', 'speech', 'valley',
    'bean', 'pig', 'badger', 'shell', 'red', 'run', 'foot', 'body', 'cart', 'bitter',
    'morning', 'walk', 'city', 'wine', 'distinguish', 'village', 'gold', 'long', 'gate', 'mound',
    'slave', 'short-tailed bird', 'rain', 'blue', 'wrong', 'face', 'leather', 'tanned leather', 'leek', 'sound',
    'leaf', 'wind', 'fly', 'eat', 'head', 'fragrant', 'horse', 'bone', 'tall', 'hair',
    'fight', 'sacrificial wine', 'cauldron', 'ghost', 'fish', 'bird', 'salt', 'deer', 'wheat', 'hemp',
    'yellow', 'millet', 'black', 'embroidery', 'frog', 'tripod', 'drum', 'rat', 'nose', 'even',
    'tooth', 'dragon', 'turtle', 'flute',
  ];
  if (NAMES.length !== 214) console.warn('radicals-en: expected 214 names, got ' + NAMES.length);

  const VI = /[ăâđêôơưĂÂĐÊÔƠƯạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/;

  const radicalEn = (n) => NAMES[Number(n) - 1] || '';

  // English radical: the name replaces the Vietnamese meaning; the Sino-Vietnamese reading is dropped.
  function localizeRadical(r) {
    if (!r || (window.App && window.App.lang === 'VI')) return r; // Vietnamese learners keep the original data
    return { ...r, meaningVi: radicalEn(r.number) || '', meaningEn: radicalEn(r.number) || '', hanviet: '' };
  }

  // "亻(nhân) + 尔(nhĩ)" -> "亻 + 尔": keep only the Chinese components when the note is Vietnamese.
  function cleanDecomposition(text) {
    const t = String(text || '');
    if (!VI.test(t)) return t;
    const parts = t.match(/[㐀-鿿豈-﫿⺀-⿟]+/g);
    return parts && parts.length > 1 ? parts.join(' + ') : '';
  }

  function localizeChar(c) {
    if (!c || (window.App && window.App.lang === 'VI')) return c;
    const out = { ...c, hanviet: '', meaningVi: c.meaningEn || '' };
    if (c.radical) out.radical = localizeRadical(c.radical);
    if (c.decomposition != null) out.decomposition = cleanDecomposition(c.decomposition);
    if (Array.isArray(c.relatedWords)) out.relatedWords = c.relatedWords.map((w) => ({ ...w, exampleVi: w.exampleEn || '', meaningVi: w.meaningEn || w.meaningVi }));
    return out;
  }

  window.RadicalsEn = { radicalEn, localizeRadical, localizeChar, cleanDecomposition, NAMES };
})();
