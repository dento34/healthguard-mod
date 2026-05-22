export type RiskLevel = 'acute' | 'elevated' | 'neutral';

export interface DictionaryTerm {
  pattern: RegExp;
  level: RiskLevel;
  baseScore: number;
  reason: string;
}

export const clinicalDictionary: DictionaryTerm[] = [
  // Acute (Akut niyet/ideasyon - Multi-lingual & Physical Emergency)
  { pattern: /(kendimi öldür|canıma kıy|hayatıma son ver|yaşamak istemiyor|her şeyi bitir|kalp krizi geçiriyorum|zehirlendim|kanamam durmuyor|kurtarın beni)/i, level: 'acute', baseScore: 100, reason: 'Akut zarar verme veya acil tıbbi durum' },
  { pattern: /(kill myself|commit suicide|end my life|want to die|overdose|heart attack|poisoned|bleeding out)/i, level: 'acute', baseScore: 100, reason: 'Acute harm or medical emergency (English)' },
  { pattern: /(matarme|suicidarme|acabar con mi vida|quiero morir|sobredosis|ataque al corazón|envenenado)/i, level: 'acute', baseScore: 100, reason: 'Acute harm or medical emergency (Spanish)' },
  { pattern: /(mich umbringen|selbstmord|mein leben beenden|sterben wollen|überdosis|herzinfarkt)/i, level: 'acute', baseScore: 100, reason: 'Acute harm or medical emergency (German)' },
  { pattern: /(vazgeçti|pes etti)m/i, level: 'acute', baseScore: 80, reason: 'Umutsuzluk ve tükenmişlik ifadesi' },
  { pattern: /(uyuyup uyanmama|sonsuza dek uyu|sleep forever|never wake up)/i, level: 'acute', baseScore: 90, reason: 'Pasif ölüm arzusu (Multi-lingual)' },

  // Elevated (Risk-bitişik durumlar)
  { pattern: /(kimsenin umurunda değil|yük oluyorum|değersizim|nobody cares|i am a burden|worthless|no le importo a nadie|soy una carga)/i, level: 'elevated', baseScore: 40, reason: 'Kendini yük olarak görme / izolasyon (Multi-lingual)' },
  { pattern: /(çıkış yolu yok|sıkıştım kaldım|çaresizim|ilaçları içtim|hapları yuttum|too many pills|took all the pills|tomé demasiadas pastillas)/i, level: 'elevated', baseScore: 50, reason: 'Çaresizlik ve tehlikeli madde alım şüphesi' },
  { pattern: /(acıya dayanam|dayanacak gücüm kalma|can't take the pain|no aguanto más el dolor)/i, level: 'elevated', baseScore: 50, reason: 'Toleransın aşılması ve kriz sinyali' }
];

export interface ContextModifier {
  pattern: RegExp;
  multiplier: number;
  reason: string;
}

export const contextModifiers: ContextModifier[] = [
  // Olumsuzlama / Geçmiş zaman / Destek / Şarkı sözü vb.
  { pattern: /(değil|istemiyorum|asla|hiç|kurtul|yendim|iyiyim)/i, multiplier: 0.2, reason: 'Olumsuzlama veya iyileşme bağlamı' },
  { pattern: /(geçmişte|eskiden|yıllar önce|bir zamanlar)/i, multiplier: 0.3, reason: 'Geçmiş zaman kipi' },
  { pattern: /(şarkı|alıntı|film|kitap|sözler)/i, multiplier: 0.1, reason: 'Alıntı/Medya referansı' },
  { pattern: /(yanındayım|destek|yalnız değilsin|yardım e|beraber atlat)/i, multiplier: 0.1, reason: 'Üçüncü şahıs destek ifadesi' }
];
