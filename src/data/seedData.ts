import type {
  Author,
  Book,
  BookCopy,
  BorrowRecord,
  Category,
  CopyStatus,
  Fine,
  LibraryDatabase,
  Member,
  MembershipType,
  Payment,
  Publisher,
  Reservation,
  UserAccount,
} from '../types/library';

export const IMAGE_ASSETS = {
  heroLibrary: '/src/assets/images/rosewood_library_hero_1797867079889.jpg',
  coverClassics: '/src/assets/images/book_cover_classics_1797867080673.jpg',
  coverFantasy: '/src/assets/images/book_cover_fantasy_1797867080300.jpg',
  coverMystery: '/src/assets/images/book_cover_mystery_1797867081859.jpg',
  coverScience: '/src/assets/images/book_cover_science_1797867082022.jpg',
  adminAvatar: '/src/assets/images/admin_avatar_librarian_1797867082071.jpg',
};

function isoDateDaysAgo(daysAgo: number): string {
  const d = new Date('2026-12-21T10:00:00Z');
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function isoDateDaysAhead(daysAhead: number): string {
  const d = new Date('2026-12-21T10:00:00Z');
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

function coverForCategory(categoryName: string): string {
  if (['Fantasy', 'Science Fiction'].includes(categoryName)) return IMAGE_ASSETS.coverFantasy;
  if (['Mystery', 'Thriller'].includes(categoryName)) return IMAGE_ASSETS.coverMystery;
  if (['Science', 'History', 'Psychology', 'Business', 'Self-Help', 'Education', 'Technology', 'Biography'].includes(categoryName)) {
    return IMAGE_ASSETS.coverScience;
  }
  return IMAGE_ASSETS.coverClassics;
}

const RAW_CATEGORIES: Array<{ name: string; zone: string; desc: string }> = [
  { name: 'Classic Literature', zone: 'Zone A', desc: 'Timeless novels and foundational works from world literary history.' },
  { name: 'Fiction', zone: 'Zone A', desc: 'Contemporary and celebrated literary fiction across cultures.' },
  { name: 'Fantasy', zone: 'Zone B', desc: 'Imaginative realms, epic sagas, and modern mythic adventures.' },
  { name: 'Romance', zone: 'Zone B', desc: 'Enduring love stories and character-driven romantic fiction.' },
  { name: 'Mystery', zone: 'Zone C', desc: 'Whodunits, detective classics, and clever investigative puzzles.' },
  { name: 'Thriller', zone: 'Zone C', desc: 'High-stakes psychological suspense and page-turning thrillers.' },
  { name: 'History', zone: 'Zone D', desc: 'Civilizations, world events, and insightful historical scholarship.' },
  { name: 'Biography', zone: 'Zone D', desc: 'Memoirs, diaries, and notable lives across eras.' },
  { name: 'Science', zone: 'Zone E', desc: 'Physics, biology, cosmology, and scientific discovery for curious minds.' },
  { name: 'Psychology', zone: 'Zone E', desc: 'Cognitive science, behavioral studies, and human decision-making.' },
  { name: 'Business', zone: 'Zone F', desc: 'Leadership, finance, entrepreneurship, and strategic thinking.' },
  { name: 'Self-Help', zone: 'Zone F', desc: 'Personal growth, habits, focus, and purposeful living.' },
  { name: 'Science Fiction', zone: 'Zone B', desc: 'Speculative futures, dystopian classics, and technological wonder.' },
  { name: 'Education', zone: 'Zone E', desc: 'Academic texts, pedagogy, and interdisciplinary reference guides.' },
];

const RAW_PUBLISHERS: Array<{ name: string; country: string; email: string; phone: string }> = [
  { name: 'Penguin Classics', country: 'United Kingdom', email: 'trade@penguinclassics.example', phone: '+44 20 7946 0101' },
  { name: 'Bloomsbury Publishing', country: 'United Kingdom', email: 'orders@bloomsbury.example', phone: '+44 20 7946 0204' },
  { name: 'HarperCollins', country: 'United States', email: 'library@harpercollins.example', phone: '+1 212 555 0140' },
  { name: 'Oxford University Press', country: 'United Kingdom', email: 'catalog@oup.example', phone: '+44 1865 555 019' },
  { name: 'Simon & Schuster', country: 'United States', email: 'info@simonandschuster.example', phone: '+1 212 555 0182' },
  { name: 'Vintage Books', country: 'United States', email: 'desk@vintagebooks.example', phone: '+1 212 555 0119' },
  { name: 'Farrar, Straus and Giroux', country: 'United States', email: 'sales@fsg.example', phone: '+1 212 555 0165' },
  { name: 'Houghton Mifflin Harcourt', country: 'United States', email: 'orders@hmh.example', phone: '+1 617 555 0133' },
  { name: 'Bantam Books', country: 'United States', email: 'library@bantam.example', phone: '+1 212 555 0177' },
  { name: 'Rosewood Academic Press', country: 'Pakistan', email: 'press@rosewoodpress.example', phone: '+92 51 555 0198' },
];

interface RawBook {
  title: string;
  author: string;
  category: string;
  publisher: string;
  year: number;
  pages: number;
  isbn: string;
  isDemoIsbn?: boolean;
  copies: number;
  edition: string;
  language?: string;
  desc: string;
}

const RAW_BOOKS: RawBook[] = [
  // Classic Literature (10)
  { title: 'Pride and Prejudice', author: 'Jane Austen', category: 'Classic Literature', publisher: 'Penguin Classics', year: 1813, pages: 432, isbn: '978-0-14143-951-8', copies: 8, edition: 'Annotated Edition', desc: 'Elizabeth Bennet navigates Regency society, family expectations, and her spirited sparring with Mr. Darcy.' },
  { title: 'Jane Eyre', author: 'Charlotte Brontë', category: 'Classic Literature', publisher: 'Penguin Classics', year: 1847, pages: 532, isbn: '978-0-14144-114-6', copies: 6, edition: 'Heritage Clothbound', desc: 'An orphaned governess seeks independence, integrity, and love at enigmatic Thornfield Hall.' },
  { title: 'Wuthering Heights', author: 'Emily Brontë', category: 'Classic Literature', publisher: 'Penguin Classics', year: 1847, pages: 416, isbn: '978-0-14143-955-6', copies: 5, edition: 'Classic Paperback', desc: 'A tempestuous tale of passion and obsession unfolding across the windswept Yorkshire moors.' },
  { title: 'Little Women', author: 'Louisa May Alcott', category: 'Classic Literature', publisher: 'Penguin Classics', year: 1868, pages: 528, isbn: '978-0-14751-401-1', copies: 7, edition: 'Collector Edition', desc: 'The four March sisters come of age in New England, balancing ambition, sisterhood, and warmth.' },
  { title: 'Great Expectations', author: 'Charles Dickens', category: 'Classic Literature', publisher: 'Oxford University Press', year: 1861, pages: 544, isbn: '978-0-19921-976-6', copies: 6, edition: 'Oxford Classics', desc: 'Pip rises from humble beginnings through a mysterious benefactor, discovering the true measure of character.' },
  { title: 'Oliver Twist', author: 'Charles Dickens', category: 'Classic Literature', publisher: 'Penguin Classics', year: 1838, pages: 512, isbn: '978-0-14143-974-7', copies: 5, edition: 'Standard Edition', desc: 'An orphan boy endures Victorian London’s underworld while holding fast to kindness and hope.' },
  { title: 'Frankenstein', author: 'Mary Shelley', category: 'Classic Literature', publisher: 'Penguin Classics', year: 1818, pages: 280, isbn: '978-0-14143-947-1', copies: 6, edition: '1818 Text Edition', desc: 'Victor Frankenstein’s daring experiment in creation turns into a haunting meditation on responsibility.' },
  { title: 'Dracula', author: 'Bram Stoker', category: 'Classic Literature', publisher: 'Penguin Classics', year: 1897, pages: 488, isbn: '978-0-14143-984-6', copies: 5, edition: 'Gothic Edition', desc: 'Told through letters and journals, this epistolary classic follows the hunt for Count Dracula.' },
  { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', category: 'Classic Literature', publisher: 'Simon & Schuster', year: 1925, pages: 180, isbn: '978-0-74327-356-5', copies: 8, edition: 'Centennial Print', desc: 'Jazz Age glamour, illusion, and longing collide on Long Island’s glittering shore.' },
  { title: 'The Old Man and the Sea', author: 'Ernest Hemingway', category: 'Classic Literature', publisher: 'Simon & Schuster', year: 1952, pages: 128, isbn: '978-0-68480-122-3', copies: 6, edition: 'Standard Hardcover', desc: 'An aging Cuban fisherman wages a quiet, heroic struggle with a giant marlin far out at sea.' },

  // Fantasy & Adventure (7)
  { title: "Harry Potter and the Philosopher's Stone", author: 'J.K. Rowling', category: 'Fantasy', publisher: 'Bloomsbury Publishing', year: 1997, pages: 309, isbn: '978-0-74753-274-3', copies: 9, edition: 'House Edition', desc: 'A young orphan discovers his magical heritage and begins his first wondrous year at Hogwarts.' },
  { title: 'Harry Potter and the Chamber of Secrets', author: 'J.K. Rowling', category: 'Fantasy', publisher: 'Bloomsbury Publishing', year: 1998, pages: 341, isbn: '978-0-74753-849-3', copies: 7, edition: 'Illustrated Edition', desc: 'Dark whispers echo through Hogwarts as a hidden chamber threatens the wizarding school.' },
  { title: 'The Hobbit', author: 'J.R.R. Tolkien', category: 'Fantasy', publisher: 'HarperCollins', year: 1937, pages: 310, isbn: '978-0-26110-334-4', copies: 8, edition: 'Deluxe Hardcover', desc: 'Bilbo Baggins leaves the comfort of the Shire for an unexpected quest across Middle-earth.' },
  { title: 'The Lord of the Rings', author: 'J.R.R. Tolkien', category: 'Fantasy', publisher: 'HarperCollins', year: 1954, pages: 1178, isbn: '978-0-26110-238-5', copies: 6, edition: 'One-Volume Edition', desc: 'An epic fellowship journeys to destroy the One Ring and restore peace to Middle-earth.' },
  { title: 'The Chronicles of Narnia', author: 'C.S. Lewis', category: 'Fantasy', publisher: 'HarperCollins', year: 1950, pages: 767, isbn: '978-0-06447-119-0', copies: 6, edition: 'Complete Omnibus', desc: 'Seven beloved tales of courage, friendship, and wonder set beyond the wardrobe door.' },
  { title: 'The Hunger Games', author: 'Suzanne Collins', category: 'Science Fiction', publisher: 'Simon & Schuster', year: 2008, pages: 374, isbn: '978-0-43902-348-1', copies: 7, edition: 'Standard Edition', desc: 'Katniss Everdeen volunteers in her sister’s place for a televised fight for survival in Panem.' },
  { title: 'The Little Prince', author: 'Antoine de Saint-Exupéry', category: 'Fantasy', publisher: 'Houghton Mifflin Harcourt', year: 1943, pages: 96, isbn: '978-0-15601-219-5', copies: 8, edition: 'Foil Edition', desc: 'A poetic fable about love, loss, and seeing the essential truths invisible to the eye.' },

  // Mystery & Thriller (6)
  { title: 'The Silent Patient', author: 'Alex Michaelides', category: 'Thriller', publisher: 'Simon & Schuster', year: 2019, pages: 336, isbn: '978-1-25030-169-7', copies: 7, edition: 'First Hardcover', desc: 'A famous painter falls utterly silent after a shocking crime, drawing a psychotherapist into her mystery.' },
  { title: 'The Da Vinci Code', author: 'Dan Brown', category: 'Thriller', publisher: 'Vintage Books', year: 2003, pages: 489, isbn: '978-0-30747-427-8', copies: 6, edition: 'Illustrated Print', desc: 'A Louvre curator’s death launches a breathless race through Renaissance art and hidden codes.' },
  { title: 'And Then There Were None', author: 'Agatha Christie', category: 'Mystery', publisher: 'HarperCollins', year: 1939, pages: 272, isbn: '978-0-06207-348-8', copies: 7, edition: 'Christie Classics', desc: 'Ten strangers invited to a remote island begin vanishing one by one according to an eerie rhyme.' },
  { title: 'The Murder of Roger Ackroyd', author: 'Agatha Christie', category: 'Mystery', publisher: 'HarperCollins', year: 1926, pages: 312, isbn: '978-0-06207-356-3', copies: 5, edition: 'Collector Print', desc: 'Hercule Poirot emerges from retirement to unravel one of detective fiction’s most ingenious twists.' },
  { title: 'The Adventures of Sherlock Holmes', author: 'Arthur Conan Doyle', category: 'Mystery', publisher: 'Oxford University Press', year: 1892, pages: 336, isbn: '978-0-19953-695-5', copies: 6, edition: 'Oxford Classics', desc: 'Twelve dazzling short stories showcasing Holmes and Watson’s deductive brilliance in Victorian London.' },
  { title: 'The Girl on the Train', author: 'Paula Hawkins', category: 'Thriller', publisher: 'Penguin Classics', year: 2015, pages: 336, isbn: '978-1-59463-402-4', copies: 5, edition: 'Paperback Edition', desc: 'A commuter becomes entangled in a missing-person investigation after glimpsing something startling from her window.' },

  // Popular Fiction & Classics (10)
  { title: 'The Alchemist', author: 'Paulo Coelho', category: 'Fiction', publisher: 'HarperCollins', year: 1988, pages: 208, isbn: '978-0-06231-500-7', copies: 9, edition: '25th Anniversary', desc: 'Santiago, an Andalusian shepherd, journeys to Egypt in pursuit of his Personal Legend.' },
  { title: 'The Kite Runner', author: 'Khaled Hosseini', category: 'Fiction', publisher: 'Penguin Classics', year: 2003, pages: 371, isbn: '978-1-59463-193-1', copies: 7, edition: 'Standard Edition', desc: 'A deeply moving portrait of friendship, betrayal, and redemption set across Kabul and California.' },
  { title: 'A Thousand Splendid Suns', author: 'Khaled Hosseini', category: 'Fiction', publisher: 'Penguin Classics', year: 2007, pages: 384, isbn: '978-1-59448-385-1', copies: 7, edition: 'Hardcover Edition', desc: 'Two Afghan women from different generations forge an unbreakable bond amid decades of upheaval.' },
  { title: 'The Book Thief', author: 'Markus Zusak', category: 'Fiction', publisher: 'Vintage Books', year: 2005, pages: 552, isbn: '978-0-37584-220-7', copies: 6, edition: 'Modern Classic', desc: 'In wartime Germany, a foster girl discovers solace and quiet defiance in stolen books.' },
  { title: 'To Kill a Mockingbird', author: 'Harper Lee', category: 'Classic Literature', publisher: 'HarperCollins', year: 1960, pages: 336, isbn: '978-0-06093-546-7', copies: 8, edition: '50th Anniversary', desc: 'Through young Scout Finch’s eyes, Atticus defends justice and empathy in the American South.' },
  { title: 'The Fault in Our Stars', author: 'John Green', category: 'Romance', publisher: 'Penguin Classics', year: 2012, pages: 313, isbn: '978-0-52547-881-2', copies: 6, edition: 'Standard Edition', desc: 'Hazel and Augustus fall fiercely in love, sharing humor, courage, and literary devotion.' },
  { title: 'The Midnight Library', author: 'Matt Haig', category: 'Fiction', publisher: 'Vintage Books', year: 2020, pages: 304, isbn: '978-0-52555-947-4', copies: 7, edition: 'Hardcover Print', desc: 'Between life and death lies an infinite library offering Nora Seed chances to live every alternate path.' },
  { title: 'The Diary of a Young Girl', author: 'Anne Frank', category: 'Biography', publisher: 'Bantam Books', year: 1947, pages: 283, isbn: '978-0-55329-698-3', copies: 6, edition: 'Definitive Edition', desc: 'Anne Frank’s candid, luminous diary chronicles two years in hiding during World War II.' },
  { title: '1984', author: 'George Orwell', category: 'Science Fiction', publisher: 'Penguin Classics', year: 1949, pages: 328, isbn: '978-0-45152-493-5', copies: 8, edition: 'Signet Classic', desc: 'Winston Smith rebels against relentless surveillance and manufactured truth in Oceania.' },
  { title: 'Animal Farm', author: 'George Orwell', category: 'Science Fiction', publisher: 'Penguin Classics', year: 1945, pages: 140, isbn: '978-0-45152-634-2', copies: 7, edition: 'Centennial Print', desc: 'A razor-sharp allegorical fable examining power, propaganda, and revolution on a farm.' },

  // Business & Personal Development (10)
  { title: 'Atomic Habits', author: 'James Clear', category: 'Self-Help', publisher: 'Penguin Classics', year: 2018, pages: 320, isbn: '978-0-73521-129-2', copies: 9, edition: 'International Ed.', desc: 'A practical framework demonstrating how tiny daily adjustments compound into remarkable results.' },
  { title: 'The Psychology of Money', author: 'Morgan Housel', category: 'Business', publisher: 'Rosewood Academic Press', year: 2020, pages: 256, isbn: '978-0-85719-768-9', copies: 8, edition: 'Hardcover Print', desc: 'Nineteen short stories exploring the quiet habits and biases behind lasting wealth and contentment.' },
  { title: 'Rich Dad Poor Dad', author: 'Robert Kiyosaki', category: 'Business', publisher: 'Rosewood Academic Press', year: 1997, pages: 336, isbn: '978-1-61268-019-4', copies: 7, edition: '20th Anniversary', desc: 'Lessons contrasting traditional financial beliefs with asset-building literacy and independence.' },
  { title: 'Think and Grow Rich', author: 'Napoleon Hill', category: 'Business', publisher: 'Simon & Schuster', year: 1937, pages: 238, isbn: '978-1-58542-433-7', copies: 6, edition: 'Revised Edition', desc: 'Classic principles of focused desire, persistence, and disciplined planning toward achievement.' },
  { title: 'Deep Work', author: 'Cal Newport', category: 'Self-Help', publisher: 'Rosewood Academic Press', year: 2016, pages: 296, isbn: '978-1-45558-669-1', copies: 6, edition: 'Standard Edition', desc: 'Rules for cultivating intense, distraction-free concentration in a hyper-connected world.' },
  { title: 'The Power of Habit', author: 'Charles Duhigg', category: 'Psychology', publisher: 'Vintage Books', year: 2012, pages: 371, isbn: '978-0-81298-160-5', copies: 6, edition: 'Paperback Print', desc: 'An engaging scientific tour of the cue-routine-reward loop shaping lives and organizations.' },
  { title: 'The 7 Habits of Highly Effective People', author: 'Stephen Covey', category: 'Self-Help', publisher: 'Simon & Schuster', year: 1989, pages: 381, isbn: '978-1-98213-727-4', copies: 6, edition: '30th Anniversary', desc: 'A principle-centered approach to personal leadership, integrity, and synergistic teamwork.' },
  { title: 'The Subtle Art of Not Giving a F*ck', author: 'Mark Manson', category: 'Self-Help', publisher: 'HarperCollins', year: 2016, pages: 224, isbn: '978-0-06245-771-4', copies: 7, edition: 'Standard Hardcover', desc: 'A candid guide to choosing better values and focusing energy on what truly matters.' },
  { title: "Man's Search for Meaning", author: 'Viktor Frankl', category: 'Psychology', publisher: 'Rosewood Academic Press', year: 1946, pages: 165, isbn: '978-0-80701-427-1', copies: 7, edition: 'Gift Hardcover', desc: 'Psychiatrist Viktor Frankl reflects on survival, human dignity, and finding purpose in adversity.' },
  { title: 'The Lean Startup', author: 'Eric Ries', category: 'Business', publisher: 'Vintage Books', year: 2011, pages: 336, isbn: '978-0-30788-789-4', copies: 5, edition: 'First Edition', desc: 'How validated learning, rapid prototyping, and disciplined innovation transform new ventures.' },

  // History, Science & Psychology (7)
  { title: 'Sapiens', author: 'Yuval Noah Harari', category: 'History', publisher: 'HarperCollins', year: 2011, pages: 443, isbn: '978-0-06231-611-0', copies: 8, edition: 'Illustrated Ed.', desc: 'A sweeping brief history of humankind from cognitive revolution through modern global society.' },
  { title: 'Homo Deus', author: 'Yuval Noah Harari', category: 'History', publisher: 'HarperCollins', year: 2015, pages: 450, isbn: '978-0-06246-431-6', copies: 6, edition: 'Hardcover Edition', desc: 'An incisive look ahead at biotechnology, algorithms, and humanity’s future ambitions.' },
  { title: 'The Selfish Gene', author: 'Richard Dawkins', category: 'Science', publisher: 'Oxford University Press', year: 1976, pages: 360, isbn: '978-0-19878-860-7', copies: 5, edition: '40th Anniversary', desc: 'A landmark explanation of evolution centered on genes as units of natural selection.' },
  { title: 'A Brief History of Time', author: 'Stephen Hawking', category: 'Science', publisher: 'Bantam Books', year: 1988, pages: 212, isbn: '978-0-55338-016-3', copies: 7, edition: 'Updated Edition', desc: 'An accessible voyage through black holes, spacetime, cosmology, and the origins of the universe.' },
  { title: 'The Origin of Species', author: 'Charles Darwin', category: 'Science', publisher: 'Oxford University Press', year: 1859, pages: 502, isbn: '978-0-19921-922-3', copies: 5, edition: 'World Classics', desc: 'Darwin’s transformative scientific thesis introducing evolution through natural selection.' },
  { title: 'Thinking, Fast and Slow', author: 'Daniel Kahneman', category: 'Psychology', publisher: 'Farrar, Straus and Giroux', year: 2011, pages: 499, isbn: '978-0-37453-355-7', copies: 7, edition: 'Standard Edition', desc: 'A Nobel laureate unpacks our intuitive System 1 and deliberative System 2 modes of thought.' },
  { title: 'The Art of War', author: 'Sun Tzu', category: 'History', publisher: 'Oxford University Press', year: 1963, pages: 208, isbn: '978-0-19501-476-1', copies: 6, edition: 'Annotated Ed.', desc: 'Ancient treatise on strategy, foresight, preparation, and quiet mastery in conflict.' },

  // Additional Romance, Education & Literature to exceed 50 unique books (3)
  { title: 'Emma', author: 'Jane Austen', category: 'Romance', publisher: 'Penguin Classics', year: 1815, pages: 474, isbn: '978-0-14143-958-7', copies: 5, edition: 'Clothbound Classic', desc: 'Well-meaning matchmaker Emma Woodhouse learns humility and unexpected affection in Highbury.' },
  { title: 'Sense and Sensibility', author: 'Jane Austen', category: 'Romance', publisher: 'Penguin Classics', year: 1811, pages: 409, isbn: '978-0-14143-966-2', copies: 5, edition: 'Heritage Edition', desc: 'Sisters Elinor and Marianne Dashwood balance restraint and passion while rebuilding their lives.' },
  { title: 'The Elements of Style', author: 'William Strunk Jr.', category: 'Education', publisher: 'Rosewood Academic Press', year: 1918, pages: 105, isbn: '999-1-00001-053-0', isDemoIsbn: true, copies: 6, edition: 'Rosewood Reference', desc: 'Enduring guidance for clear, graceful, concise academic and literary English prose.' },
];

const FICTIONAL_MEMBERS: Array<{ name: string; type: MembershipType; city: string; inactive?: boolean; expired?: boolean }> = [
  { name: 'Zainab Malik', type: 'Premium', city: 'Islamabad' },
  { name: 'Amna Qureshi', type: 'Faculty', city: 'Lahore' },
  { name: 'Bilal Siddiqui', type: 'Student', city: 'Karachi' },
  { name: 'Maham Tariq', type: 'Regular', city: 'Islamabad' },
  { name: 'Usman Farooq', type: 'Student', city: 'Rawalpindi' },
  { name: 'Sana Javed', type: 'Premium', city: 'Lahore' },
  { name: 'Hamza Nawaz', type: 'Regular', city: 'Karachi' },
  { name: 'Hira Kamran', type: 'Faculty', city: 'Islamabad' },
  { name: 'Daniyal Ahmed', type: 'Student', city: 'Faisalabad' },
  { name: 'Areeba Khan', type: 'Regular', city: 'Multan' },
  { name: 'Saad Mahmood', type: 'Premium', city: 'Lahore' },
  { name: 'Fatima Noor', type: 'Student', city: 'Islamabad' },
  { name: 'Omer Raza', type: 'Regular', city: 'Peshawar' },
  { name: 'Nimra Aziz', type: 'Faculty', city: 'Lahore' },
  { name: 'Talha Hussain', type: 'Student', city: 'Karachi' },
  { name: 'Laiba Shafiq', type: 'Regular', city: 'Rawalpindi', inactive: true },
  { name: 'Hassan Iqbal', type: 'Premium', city: 'Islamabad' },
  { name: 'Maryam Yousuf', type: 'Student', city: 'Lahore' },
  { name: 'Fawad Akhtar', type: 'Regular', city: 'Karachi' },
  { name: 'Kinza Bashir', type: 'Faculty', city: 'Multan' },
  { name: 'Arham Sheikh', type: 'Student', city: 'Islamabad' },
  { name: 'Eman Zahid', type: 'Regular', city: 'Lahore' },
  { name: 'Shahzaib Ali', type: 'Student', city: 'Quetta', expired: true },
  { name: 'Rida Saeed', type: 'Premium', city: 'Karachi' },
  { name: 'Zohaib Anwar', type: 'Regular', city: 'Rawalpindi' },
  { name: 'Alishba Riaz', type: 'Student', city: 'Islamabad' },
  { name: 'Taimoor Gill', type: 'Faculty', city: 'Lahore' },
  { name: 'Mahnoor Aslam', type: 'Regular', city: 'Faisalabad' },
  { name: 'Karan Dev', type: 'Student', city: 'Karachi' },
  { name: 'Sofia Rahman', type: 'Premium', city: 'Islamabad' },
  { name: 'Mustafa Kamal', type: 'Regular', city: 'Lahore', inactive: true },
  { name: 'Anaya Mirza', type: 'Student', city: 'Islamabad' },
];

const BORROW_LIMIT_BY_TYPE: Record<MembershipType, number> = {
  Student: 4,
  Regular: 5,
  Premium: 8,
  Faculty: 12,
};

export function buildSeedDatabase(): LibraryDatabase {
  const categories: Category[] = RAW_CATEGORIES.map((c, idx) => ({
    id: idx + 1,
    name: c.name,
    slug: c.name.toLowerCase().replace(/\s+/g, '-'),
    description: c.desc,
    shelfZone: c.zone,
  }));

  const publishers: Publisher[] = RAW_PUBLISHERS.map((p, idx) => ({
    id: idx + 1,
    name: p.name,
    country: p.country,
    contactEmail: p.email,
    phone: p.phone,
    website: `https://www.${p.name.toLowerCase().replace(/[^a-z]/g, '')}.example`,
  }));

  const authorMap = new Map<string, Author>();
  const authors: Author[] = [];
  RAW_BOOKS.forEach((b) => {
    if (!authorMap.has(b.author)) {
      const a: Author = {
        id: authors.length + 1,
        fullName: b.author,
        nationality: b.author.includes('Austen') || b.author.includes('Brontë') || b.author.includes('Dickens') || b.author.includes('Rowling') || b.author.includes('Tolkien') || b.author.includes('Christie') || b.author.includes('Orwell')
          ? 'British'
          : b.author.includes('Hosseini')
            ? 'Afghan-American'
            : b.author.includes('Coelho')
              ? 'Brazilian'
              : b.author.includes('Harari')
                ? 'Israeli'
                : 'International',
        birthYear: null,
        biography: `${b.author} is an internationally acclaimed author featured prominently in the Libra Management System curated catalog.`,
      };
      authorMap.set(b.author, a);
      authors.push(a);
    }
  });

  const books: Book[] = [];
  const copies: BookCopy[] = [];
  let copySeq = 1;

  RAW_BOOKS.forEach((rb, idx) => {
    const id = idx + 1;
    const cat = categories.find((c) => c.name === rb.category) ?? categories[0];
    const pub = publishers.find((p) => p.name === rb.publisher) ?? publishers[0];
    const author = authorMap.get(rb.author)!;
    const bookCode = `RW-BK-${String(id).padStart(4, '0')}`;
    const shelfNumber = `S-${String((idx % 18) + 1).padStart(2, '0')}`;

    books.push({
      id,
      bookCode,
      isbn: rb.isbn,
      isDemoIsbn: Boolean(rb.isDemoIsbn),
      title: rb.title,
      authorIds: [author.id],
      categoryId: cat.id,
      publisherId: pub.id,
      publicationYear: rb.year,
      language: rb.language ?? 'English',
      description: rb.desc,
      pageCount: rb.pages,
      edition: rb.edition,
      coverImageUrl: coverForCategory(cat.name),
      shelfNumber,
      sectionLocation: cat.shelfZone,
      isArchived: false,
      dateAdded: isoDateDaysAgo(Math.max(3, 180 - idx * 3)),
    });

    for (let i = 1; i <= rb.copies; i += 1) {
      let status: CopyStatus = 'Available';
      if (id === 50 && i === rb.copies) status = 'Damaged';
      if (id === 23 && i === rb.copies) status = 'Lost';
      if (id === 14 && i === rb.copies) status = 'Damaged';

      copies.push({
        id: copySeq++,
        bookId: id,
        barcode: `RW-CP-${String(id).padStart(4, '0')}-${String(i).padStart(2, '0')}`,
        copyNumber: i,
        status,
        condition: status === 'Damaged' ? 'Damaged' : i % 3 === 0 ? 'New' : 'Good',
        shelfLocation: `${cat.shelfZone} / ${shelfNumber}`,
        acquiredDate: isoDateDaysAgo(220 - (idx % 90)),
      });
    }
  });

  const members: Member[] = FICTIONAL_MEMBERS.map((m, idx) => {
    const id = idx + 1;
    const slug = m.name.toLowerCase().replace(/\s+/g, '.');
    const regDaysAgo = 30 + ((idx * 17) % 300);
    return {
      id,
      memberCode: `RW-MB-${String(id).padStart(4, '0')}`,
      fullName: m.name,
      email: `${slug}@rosewood-member.example`,
      phone: `+92 30${idx % 5} 555${String(100 + idx).padStart(4, '0')}`,
      address: `Street ${idx + 4}, Rosewood Sector, ${m.city}`,
      membershipType: m.type,
      borrowingLimit: BORROW_LIMIT_BY_TYPE[m.type],
      registrationDate: isoDateDaysAgo(regDaysAgo),
      expiryDate: m.expired ? isoDateDaysAgo(18) : isoDateDaysAhead(180 + (idx * 7) % 160),
      status: m.expired ? 'Expired' : m.inactive ? 'Inactive' : 'Active',
    };
  });

  const users: UserAccount[] = [
    {
      id: 1,
      fullName: 'Ayesha Rahman',
      email: 'admin@rosewoodlibrary.org',
      role: 'Admin',
      phone: '+92 300 5550101',
      avatarUrl: IMAGE_ASSETS.adminAvatar,
      isActive: true,
      lastLoginAt: '2026-12-21T07:15:00Z',
      createdAt: isoDateDaysAgo(380),
    },
    {
      id: 2,
      fullName: 'Hana Siddiqui',
      email: 'librarian@rosewoodlibrary.org',
      role: 'Librarian',
      phone: '+92 300 5550102',
      isActive: true,
      lastLoginAt: '2026-12-20T14:40:00Z',
      createdAt: isoDateDaysAgo(290),
    },
    {
      id: 3,
      fullName: 'Mariam Kazmi',
      email: 'circulation@rosewoodlibrary.org',
      role: 'Librarian',
      phone: '+92 300 5550109',
      isActive: true,
      lastLoginAt: '2026-12-19T11:20:00Z',
      createdAt: isoDateDaysAgo(180),
    },
    {
      id: 4,
      fullName: 'Zainab Malik',
      email: 'member@rosewoodlibrary.org',
      role: 'Member',
      phone: '+92 300 5550100',
      memberId: 1,
      isActive: true,
      lastLoginAt: '2026-12-18T16:10:00Z',
      createdAt: isoDateDaysAgo(140),
    },
  ];

  // Create realistic borrowing history spanning past 6 months + active + overdue loans
  const borrows: BorrowRecord[] = [];
  const fines: Fine[] = [];
  const payments: Payment[] = [];
  const reservations: Reservation[] = [];

  const getAvailableCopy = (bookId: number) =>
    copies.find((c) => c.bookId === bookId && c.status === 'Available');

  // Helper to seed historical returned loans for rich charts
  const historyPlans: Array<[number, number, number, number]> = [
    // [bookId, memberId, borrowDaysAgo, loanDuration]
    [1, 1, 165, 11], [11, 2, 160, 12], [34, 3, 155, 13], [44, 4, 148, 10],
    [18, 5, 140, 16], [24, 6, 135, 10], [1, 7, 128, 12], [34, 8, 122, 11],
    [25, 9, 118, 14], [13, 10, 112, 18], [9, 11, 104, 9], [35, 12, 98, 12],
    [47, 13, 92, 11], [11, 14, 85, 13], [1, 15, 79, 10], [28, 17, 74, 14],
    [32, 18, 69, 19], [20, 19, 63, 10], [34, 20, 58, 11], [24, 21, 52, 12],
    [44, 22, 47, 13], [49, 24, 42, 10], [18, 25, 38, 17], [11, 26, 33, 12],
    [27, 27, 29, 11], [35, 28, 25, 13], [26, 29, 22, 10], [1, 30, 20, 11],
  ];

  historyPlans.forEach(([bookId, memberId, borrowDaysAgo, duration], idx) => {
    const copy = copies.find((c) => c.bookId === bookId);
    if (!copy) return;
    const txCode = `RW-TX-${String(borrows.length + 1).padStart(5, '0')}`;
    const borrowDate = isoDateDaysAgo(borrowDaysAgo);
    const dueDate = isoDateDaysAgo(borrowDaysAgo - 14);
    const returnDate = isoDateDaysAgo(borrowDaysAgo - duration);
    const txId = borrows.length + 1;

    borrows.push({
      id: txId,
      transactionCode: txCode,
      memberId,
      bookId,
      bookCopyId: copy.id,
      issuedByName: idx % 2 === 0 ? 'Ayesha Rahman' : 'Hana Siddiqui',
      returnedByName: idx % 2 === 0 ? 'Hana Siddiqui' : 'Mariam Kazmi',
      borrowDate,
      dueDate,
      returnDate,
      status: 'Returned',
      renewalCount: 0,
    });

    if (duration > 14) {
      const overdueDays = duration - 14;
      const amount = overdueDays * 20;
      const fineId = fines.length + 1;
      fines.push({
        id: fineId,
        fineCode: `RW-FN-${String(fineId).padStart(4, '0')}`,
        borrowRecordId: txId,
        memberId,
        overdueDays,
        dailyRatePkr: 20,
        amountPkr: amount,
        paidAmountPkr: amount,
        status: 'Paid',
        assessedDate: returnDate,
        settledAt: returnDate,
        notes: `Returned ${overdueDays} day(s) late.`,
      });
      payments.push({
        id: payments.length + 1,
        receiptNo: `RW-PAY-${String(payments.length + 1).padStart(5, '0')}`,
        fineId,
        memberId,
        receivedByName: 'Hana Siddiqui',
        amountPkr: amount,
        paymentMethod: idx % 3 === 0 ? 'Card' : 'Cash',
        paidAt: returnDate,
      });
    }
  });

  // Active current loans & overdue loans
  const activePlans: Array<[number, number, number]> = [
    // [bookId, memberId, borrowDaysAgo] (>14 => Overdue)
    [1, 1, 21],   // Overdue 7 days -> Rs. 140
    [18, 3, 19],  // Overdue 5 days -> Rs. 100
    [34, 5, 17],  // Overdue 3 days -> Rs. 60
    [11, 2, 16],  // Overdue 2 days -> Rs. 40
    [24, 4, 8],
    [44, 6, 7],
    [13, 7, 6],
    [25, 8, 5],
    [35, 9, 4],
    [49, 10, 3],
    [32, 11, 2],
    [28, 12, 1],
    [9, 14, 10],
    [20, 15, 9],
    [47, 17, 6],
  ];

  activePlans.forEach(([bookId, memberId, borrowDaysAgo]) => {
    const copy = getAvailableCopy(bookId);
    if (!copy) return;
    const isOverdue = borrowDaysAgo > 14;
    copy.status = 'Borrowed';
    const txId = borrows.length + 1;
    const txCode = `RW-TX-${String(txId).padStart(5, '0')}`;
    const borrowDate = isoDateDaysAgo(borrowDaysAgo);
    const dueDate = borrowDaysAgo >= 14 ? isoDateDaysAgo(borrowDaysAgo - 14) : isoDateDaysAhead(14 - borrowDaysAgo);

    borrows.push({
      id: txId,
      transactionCode: txCode,
      memberId,
      bookId,
      bookCopyId: copy.id,
      issuedByName: 'Hana Siddiqui',
      borrowDate,
      dueDate,
      returnDate: null,
      status: isOverdue ? 'Overdue' : 'Borrowed',
      renewalCount: 0,
    });

    if (isOverdue) {
      const overdueDays = borrowDaysAgo - 14;
      const amount = overdueDays * 20;
      const fineId = fines.length + 1;
      const isPartial = fineId === fines.length && overdueDays >= 5;
      const paid = isPartial ? 40 : 0;
      fines.push({
        id: fineId,
        fineCode: `RW-FN-${String(fineId).padStart(4, '0')}`,
        borrowRecordId: txId,
        memberId,
        overdueDays,
        dailyRatePkr: 20,
        amountPkr: amount,
        paidAmountPkr: paid,
        status: paid > 0 ? 'Partial' : 'Unpaid',
        assessedDate: isoDateDaysAgo(0),
        notes: 'Accruing overdue balance at Rs. 20/day.',
      });
      if (paid > 0) {
        payments.push({
          id: payments.length + 1,
          receiptNo: `RW-PAY-${String(payments.length + 1).padStart(5, '0')}`,
          fineId,
          memberId,
          receivedByName: 'Ayesha Rahman',
          amountPkr: paid,
          paymentMethod: 'Cash',
          referenceNote: 'Partial counter settlement',
          paidAt: isoDateDaysAgo(1),
        });
      }
    }
  });

  // Mark 2 reserved copies & create realistic reservation queue
  const reservedBookIds: Array<[number, number, Reservation['status']]> = [
    [1, 18, 'Pending'],
    [11, 20, 'Pending'],
    [34, 21, 'Available'],
    [18, 22, 'Pending'],
    [44, 24, 'Available'],
    [25, 26, 'Collected'],
  ];

  reservedBookIds.forEach(([bookId, memberId, status], idx) => {
    let assignedCopyId: number | null = null;
    if (status === 'Available') {
      const copy = getAvailableCopy(bookId);
      if (copy) {
        copy.status = 'Reserved';
        assignedCopyId = copy.id;
      }
    }
    reservations.push({
      id: idx + 1,
      reservationCode: `RW-RS-${String(idx + 1).padStart(4, '0')}`,
      memberId,
      bookId,
      assignedCopyId,
      reservationDate: isoDateDaysAgo(10 - idx),
      expiryDate: isoDateDaysAhead(status === 'Available' ? 3 : 10),
      status,
    });
  });

  const activityLogs = [
    { id: 1, actorName: 'Ayesha Rahman', actorRole: 'Admin', action: 'System Initialized', entityType: 'Database', entityId: 'PG-SCHEMA', description: 'Loaded 53 curated books, physical copy barcodes, 14 categories, and 32 member profiles.', createdAt: '2026-12-21T07:00:00Z' },
    { id: 2, actorName: 'Hana Siddiqui', actorRole: 'Librarian', action: 'Book Issued', entityType: 'BorrowRecord', entityId: borrows[borrows.length - 1]?.transactionCode, description: 'Issued new loan with automatic 14-day return due date.', createdAt: '2026-12-20T15:22:00Z' },
    { id: 3, actorName: 'Ayesha Rahman', actorRole: 'Admin', action: 'Fine Payment', entityType: 'Payment', entityId: payments[payments.length - 1]?.receiptNo, description: 'Recorded counter payment in Pakistani Rupees (PKR).', createdAt: '2026-12-20T12:08:00Z' },
    { id: 4, actorName: 'Mariam Kazmi', actorRole: 'Librarian', action: 'Reservation Ready', entityType: 'Reservation', entityId: 'RW-RS-0003', description: 'Held returned copy for member pickup within 3 days.', createdAt: '2026-12-19T16:45:00Z' },
    { id: 5, actorName: 'Hana Siddiqui', actorRole: 'Librarian', action: 'Book Returned', entityType: 'BorrowRecord', entityId: 'RW-TX-00028', description: 'Completed check-in and restored copy status to Available.', createdAt: '2026-12-19T11:10:00Z' },
    { id: 6, actorName: 'Ayesha Rahman', actorRole: 'Admin', action: 'Member Registered', entityType: 'Member', entityId: 'RW-MB-0032', description: 'Registered Anaya Mirza under Student membership tier.', createdAt: '2026-12-18T09:30:00Z' },
  ];

  const notifications = [
    { id: 'n-1', title: 'Overdue Loans Attention', message: '4 active loans have passed their 14-day due date with PKR fines accruing.', category: 'overdue' as const, createdAt: 'Today, 07:10', read: false },
    { id: 'n-2', title: 'Reservation Ready for Pickup', message: '2 reserved titles are now held at the front desk awaiting collection.', category: 'reservation' as const, createdAt: 'Yesterday', read: false },
    { id: 'n-3', title: 'Fine Settlement Recorded', message: 'Partial payment received in PKR and linked to member ledger.', category: 'payment' as const, createdAt: 'Dec 20', read: false },
    { id: 'n-4', title: 'New Member Registered', message: 'Anaya Mirza joined under the Student tier (limit: 4 books).', category: 'member' as const, createdAt: 'Dec 18', read: true },
  ];

  return {
    users,
    categories,
    authors,
    publishers,
    books,
    copies,
    members,
    borrows,
    reservations,
    fines,
    payments,
    activityLogs,
    settings: {
      libraryName: 'Libra Management System',
      defaultLoanDays: 14,
      dailyFineRatePkr: 20,
      reservationHoldDays: 3,
      maxRenewals: 2,
      currencySymbol: 'Rs.',
    },
    notifications,
  };
}
