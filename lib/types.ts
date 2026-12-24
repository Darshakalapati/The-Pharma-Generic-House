/**
 * Featured-shelf categories, then the directory's own five. `category` is a
 * text column as of migration 0020, so this union documents the values the UI
 * offers rather than anything the database enforces.
 */
export type ProductCategory =
  | 'general'
  | 'pharma'
  | 'ayurvedic'
  | 'cosmetic'
  | 'medicine'
  | 'herbal'
  | 'surgical'
  | 'wellness';

/** Which of the two product layers a row belongs to. See migration 0020. */
export type ListingType = 'featured' | 'directory';
/** The three built-in specialties. Any other value is free text the admin typed. */
export type DoctorSpecialty = 'nadi' | 'physiotherapy' | 'homeopathy';
export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type TestBookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type EnquiryStatus = 'new' | 'contacted' | 'completed';
export type CallbackStatus = 'pending' | 'called' | 'closed';
export type CallbackSource = 'band' | 'slidein';
export type MessageStatus = 'new' | 'read' | 'replied';
export type CollectionType = 'shop' | 'home';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  description: string | null;
  image_url: string | null;
  in_stock: boolean;
  /** Shows the "our own brand" badge on the card and in the quick-view. */
  is_own_brand: boolean;
  listing_type: ListingType;
  created_at: string;
}

/**
 * The only four columns the public directory needs.
 *
 * There are ~4,000 of these rows, so the page deliberately selects nothing
 * else — no description, no image_url. The quick-view renders from this shape
 * and simply has no image block to show.
 */
export interface DirectoryProduct {
  id: string;
  name: string;
  category: string;
  in_stock: boolean;
}

export interface Doctor {
  id: string;
  name: string;
  /** One of the three built-ins, or any custom specialty typed by the admin. */
  specialty: string;
  /** Free text, e.g. "MBBS, MD (Cardiology)". Hidden entirely when empty. */
  qualifications: string | null;
  bio: string | null;
  photo_url: string | null;
  consultation_fee: number | null;
  available_days: string[];
  available_time_start: string | null;
  available_time_end: string | null;
  slot_duration_minutes: number;
  is_active: boolean;
  is_on_request: boolean;
  display_order: number;
  created_at: string;
}

export interface Appointment {
  id: string;
  doctor_id: string;
  patient_name: string;
  patient_phone: string;
  patient_age: number | null;
  preferred_date: string;
  preferred_time: string;
  notes: string | null;
  status: AppointmentStatus;
  created_at: string;
  doctor?: Doctor;
}

export interface MedicalTest {
  id: string;
  name: string;
  description: string | null;
  price: number | null;
  is_active: boolean;
  created_at: string;
}

export interface TestBooking {
  id: string;
  test_id: string;
  patient_name: string;
  patient_phone: string;
  patient_address: string | null;
  preferred_date: string;
  collection_type: CollectionType;
  status: TestBookingStatus;
  notes: string | null;
  created_at: string;
  test?: MedicalTest;
}

export interface EnquiryItem {
  product_id: string;
  product_name: string;
  quantity: number;
}

export interface Enquiry {
  id: string;
  customer_name: string;
  customer_phone: string;
  items: EnquiryItem[];
  status: EnquiryStatus;
  notes: string | null;
  created_at: string;
}

export interface CallbackRequest {
  id: string;
  /** Ten bare digits, no country code — see migration 0017. */
  phone: string;
  source: CallbackSource | string;
  status: CallbackStatus;
  note: string | null;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  message: string;
  status: MessageStatus;
  created_at: string;
}

export interface Setting {
  id: string;
  key: string;
  value: any;
}

export interface ShopSettings {
  reservation_pickup_enabled: boolean;
  shop_phone: string;
  shop_whatsapp: string;
  shop_address: string;
  /** Admin-uploaded section photos; empty string falls back to the bundled image. */
  diagnostics_photo_url: string;
  about_photo_url: string;
  /** Admin-editable note in the WhatsApp helper; empty falls back to the dictionary. */
  whatsapp_reply_note: string;
  /** Copied from the Google Business Profile. Null until an admin fills them in;
   *  the rating badge renders only when both are present. */
  google_rating: number | null;
  google_review_count: number | null;
  /** Home-page highlight statement, per language. Empty means "use the
   *  built-in wording for this language" — see ContrastBand for the rule. */
  contrast_line1_en: string;
  contrast_line2_en: string;
  contrast_line1_te: string;
  contrast_line2_te: string;
  /** Sunday walk-in window for lab tests (24-hour "HH:MM") and how many
   *  minutes the technician takes to reach the shop on other days. Every
   *  public sentence that mentions them is filled from these three. */
  test_day_start: string;
  test_day_end: string;
  technician_minutes: number;
}

export type AnnouncementColor = 'plum' | 'teal';

export interface Announcement {
  id: string;
  /** Internal label for the admin list — never shown to customers. */
  title: string;
  text: string;
  link_label: string | null;
  link_url: string | null;
  background_color: AnnouncementColor;
  is_active: boolean;
  updated_at: string;
  created_at: string;
}

export type VideoType = 'testimonial' | 'review' | 'announcement';
export type VideoSource = 'upload' | 'youtube' | 'instagram';

export interface Video {
  id: string;
  title: string;
  customer_name: string | null;
  video_type: VideoType;
  video_url: string;
  video_source: VideoSource;
  thumbnail_url: string | null;
  description: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Review {
  id: string;
  customer_name: string;
  stars: number;
  review_text: string;
  review_date_label: string;
  source: string;
  is_active: boolean;
  display_order: number;
  created_at: string;
}

/** A photograph in the home page hero rotation. */
export interface HeroPhoto {
  id: string;
  image_url: string;
  alt_text: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

/** A person featured in the "Our story" section on the home page. */
export interface FamilyMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  photo_url: string | null;
  quote_text: string | null;
  quote_attribution: string | null;
  display_order: number;
  is_active: boolean;
  is_featured_quote: boolean;
  created_at: string;
}

/** A question from the home page accordion. Telugu fields are optional. */
export interface Faq {
  id: string;
  question: string;
  answer: string;
  question_te: string | null;
  answer_te: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export type BannerType = 'image' | 'text';
export type BannerBackgroundStyle = 'plum' | 'teal' | 'cream';

export interface PromoBanner {
  id: string;
  title: string;
  banner_type: BannerType;
  image_url: string | null;
  headline: string | null;
  subheading: string | null;
  button_label: string | null;
  button_link: string | null;
  background_style: BannerBackgroundStyle;
  display_order: number;
  is_active: boolean;
  created_at: string;
}
