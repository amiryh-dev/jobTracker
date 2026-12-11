// Only the Phosphor icons the app uses, imported one by one so the bundle stays small
// (the icon font from the CDN was ~270 KB).
import {
  AddressBook, ArrowLeft, ArrowRight, BookOpen, CalendarBlank, CalendarCheck, CaretRight, ChatCenteredText, Check, CheckCircle,
  Compass, FileText, Folder, Gift, Kanban, ListBullets, MagnifyingGlass, Moon, PaperPlaneTilt, Plus, PuzzlePiece, SignOut,
  Sparkle, SquaresFour, Sun, Target, UserCircle,
} from '@phosphor-icons/react';

const ICONS = {
  'address-book': AddressBook, 'arrow-left': ArrowLeft, 'arrow-right': ArrowRight, 'book-open': BookOpen,
  'calendar-blank': CalendarBlank, 'calendar-check': CalendarCheck, 'caret-right': CaretRight,
  'chat-centered-text': ChatCenteredText, check: Check, 'check-circle': CheckCircle, compass: Compass,
  'file-text': FileText, folder: Folder, gift: Gift, kanban: Kanban, 'list-bullets': ListBullets,
  'magnifying-glass': MagnifyingGlass, moon: Moon, 'paper-plane-tilt': PaperPlaneTilt, plus: Plus,
  'puzzle-piece': PuzzlePiece, 'sign-out': SignOut, sparkle: Sparkle, 'squares-four': SquaresFour, sun: Sun,
  target: Target, 'user-circle': UserCircle,
};

export default function Icon({ name, fill = false, className = 'icon' }) {
  const Svg = ICONS[name];
  return Svg ? <Svg size='1em' weight={fill ? 'fill' : 'regular'} className={className} aria-hidden='true' /> : null;
}
