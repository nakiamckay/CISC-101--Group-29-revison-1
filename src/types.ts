export type Gender = 'Male' | 'Female' | 'Non-binary' | 'Other';
export type RelationshipGoal = 'Long-term' | 'Short-term' | 'Casual' | 'Friendship' | 'Marriage';
export type SobrietyStatus = 'Sober' | 'Social Drinker' | 'Occasional' | 'Not Sober';

export interface UserProfile {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  location: string;
  interests: string[];
  hobbies: string[];
  employment: string;
  sobriety: SobrietyStatus;
  relationshipGoal: RelationshipGoal;
  bio: string;
  avatar: string;
  
  // Preferences
  genderPreference: Gender[];
  sobrietyPreference: SobrietyStatus[];
  agePreferenceMin: number;
  agePreferenceMax: number;
}

export interface Message {
  id: string;
  senderId: 'lovebug' | string;
  text: string;
  timestamp: number;
}

export interface Match {
  id: string;
  user: UserProfile;
  lovebugIntro: string;
  dateIdea: string;
  messages: Message[];
  isUnmatched: boolean;
}
