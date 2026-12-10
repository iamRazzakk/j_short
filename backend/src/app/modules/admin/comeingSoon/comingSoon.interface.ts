export interface IComingSoon {
     title: string;
     category: string;
     videoOriginalId?: string;
     duration?: string;
     equipment: string[];
     thumbnailUrl: string;
     libraryId?: string;
     videoId?: string;
     videoUrl?: string;
     redirectUrl: string;
     isReady: 'comingSoon' | 'itsHere' | 'CheckThisOut';
     type: 'video' | 'challenge';
     challengeId?: string;
     description?: string;
     status: 'active' | 'inactive';
}
