// Only the Phosphor icons the app uses, imported one by one so the bundle stays small
// (the icon font from the CDN was ~270 KB).
import {
  AddressBook, ArrowLeft, CalendarBlank, CalendarCheck, CaretRight, ChatCenteredText, Check, CheckCircle,
  Compass, Kanban, ListBullets, MagnifyingGlass, Moon, PaperPlaneTilt, Plus, SignOut, SquaresFour, Sun, UserCircle,
} from '@phosphor-icons/react';

const ICONS = {
  'address-book': AddressBook, 'arrow-left': ArrowLeft, 'calendar-blank': CalendarBlank, 'calendar-check': CalendarCheck,
  'caret-right': CaretRight, 'chat-centered-text': ChatCenteredText, check: Check, 'check-circle': CheckCircle,
  compass: Compass, kanban: Kanban, 'list-bullets': ListBullets, 'magnifying-glass': MagnifyingGlass, moon: Moon,
  'paper-plane-tilt': PaperPlaneTilt, plus: Plus, 'sign-out': SignOut, 'squares-four': SquaresFour, sun: Sun,
  'user-circle': UserCircle,
};

export default function Icon({ name, fill = false, className = 'icon' }) {
  const Svg = ICONS[name];
  return Svg ? <Svg size="1em" weight={fill ? 'fill' : 'regular'} className={className} aria-hidden="true" /> : null;
}
