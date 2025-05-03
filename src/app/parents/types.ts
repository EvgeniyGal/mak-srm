import { DocumentData } from "firebase/firestore";

export interface Parent extends DocumentData {
    id: string;
    name: string;
  }

