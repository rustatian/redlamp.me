import { useEffect, useRef, useState } from 'react';
import { useOsAppearance } from '../../shell/OsAppearanceContext';
import { mountSnowCanvas, type SnowController } from '../../shell/snow';

const TREE_MODES = ['twinkle', 'festive', 'steady'] as const;
type TreeMode = (typeof TREE_MODES)[number];

const TREE_MODE_LABELS: Record<TreeMode, string> = {
	twinkle: 'Гирлянда ёлки: мягкое мерцание',
	festive: 'Гирлянда ёлки: праздничный режим',
	steady: 'Гирлянда ёлки: ровный свет',
};

function GarlandSvg() {
	return (
		<svg className="ny-garland-svg" viewBox="0 0 360 26" preserveAspectRatio="xMidYMin slice" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="0" y="1" width="2" height="1" fill="#E4F5FF" />
          <rect x="90" y="1" width="2" height="1" fill="#E4F5FF" />
          <rect x="180" y="1" width="2" height="1" fill="#E4F5FF" />
          <rect x="270" y="1" width="2" height="1" fill="#E4F5FF" />
          <rect x="9" y="3" width="2" height="1" fill="#E4F5FF" />
          <rect x="81" y="3" width="2" height="1" fill="#E4F5FF" />
          <rect x="99" y="3" width="2" height="1" fill="#E4F5FF" />
          <rect x="171" y="3" width="2" height="1" fill="#E4F5FF" />
          <rect x="189" y="3" width="2" height="1" fill="#E4F5FF" />
          <rect x="261" y="3" width="2" height="1" fill="#E4F5FF" />
          <rect x="279" y="3" width="2" height="1" fill="#E4F5FF" />
          <rect x="351" y="3" width="2" height="1" fill="#E4F5FF" />
          <rect x="73" y="4" width="1" height="1" fill="#E4F5FF" />
          <rect x="163" y="4" width="1" height="1" fill="#E4F5FF" />
          <rect x="253" y="4" width="1" height="1" fill="#E4F5FF" />
          <rect x="343" y="4" width="1" height="1" fill="#E4F5FF" />
          <rect x="18" y="5" width="2" height="1" fill="#E4F5FF" />
          <rect x="72" y="5" width="1" height="1" fill="#E4F5FF" />
          <rect x="108" y="5" width="2" height="1" fill="#E4F5FF" />
          <rect x="162" y="5" width="1" height="1" fill="#E4F5FF" />
          <rect x="198" y="5" width="2" height="1" fill="#E4F5FF" />
          <rect x="252" y="5" width="1" height="1" fill="#E4F5FF" />
          <rect x="288" y="5" width="2" height="1" fill="#E4F5FF" />
          <rect x="342" y="5" width="1" height="1" fill="#E4F5FF" />
          <rect x="27" y="6" width="2" height="1" fill="#E4F5FF" />
          <rect x="36" y="6" width="2" height="1" fill="#E4F5FF" />
          <rect x="46" y="6" width="1" height="1" fill="#E4F5FF" />
          <rect x="54" y="6" width="2" height="1" fill="#E4F5FF" />
          <rect x="63" y="6" width="2" height="1" fill="#E4F5FF" />
          <rect x="117" y="6" width="2" height="1" fill="#E4F5FF" />
          <rect x="126" y="6" width="2" height="1" fill="#E4F5FF" />
          <rect x="136" y="6" width="1" height="1" fill="#E4F5FF" />
          <rect x="144" y="6" width="2" height="1" fill="#E4F5FF" />
          <rect x="153" y="6" width="2" height="1" fill="#E4F5FF" />
          <rect x="207" y="6" width="2" height="1" fill="#E4F5FF" />
          <rect x="216" y="6" width="2" height="1" fill="#E4F5FF" />
          <rect x="226" y="6" width="1" height="1" fill="#E4F5FF" />
          <rect x="234" y="6" width="2" height="1" fill="#E4F5FF" />
          <rect x="243" y="6" width="2" height="1" fill="#E4F5FF" />
          <rect x="297" y="6" width="2" height="1" fill="#E4F5FF" />
          <rect x="306" y="6" width="2" height="1" fill="#E4F5FF" />
          <rect x="316" y="6" width="1" height="1" fill="#E4F5FF" />
          <rect x="324" y="6" width="2" height="1" fill="#E4F5FF" />
          <rect x="333" y="6" width="1" height="1" fill="#E4F5FF" />
          <rect x="45" y="7" width="1" height="1" fill="#E4F5FF" />
          <rect x="135" y="7" width="1" height="1" fill="#E4F5FF" />
          <rect x="225" y="7" width="1" height="1" fill="#E4F5FF" />
          <rect x="315" y="7" width="1" height="1" fill="#E4F5FF" />
          <rect x="334" y="10" width="1" height="1" fill="#E4F5FF" />
          <rect x="332" y="11" width="1" height="1" fill="#E4F5FF" />
          <rect x="334" y="11" width="1" height="1" fill="#E4F5FF" />
          <rect x="336" y="11" width="1" height="1" fill="#E4F5FF" />
          <rect x="334" y="12" width="1" height="1" fill="#E4F5FF" />
          <rect x="331" y="13" width="3" height="1" fill="#E4F5FF" />
          <rect x="335" y="13" width="3" height="1" fill="#E4F5FF" />
          <rect x="334" y="14" width="1" height="1" fill="#E4F5FF" />
          <rect x="332" y="15" width="1" height="1" fill="#E4F5FF" />
          <rect x="334" y="15" width="1" height="1" fill="#E4F5FF" />
          <rect x="336" y="15" width="1" height="1" fill="#E4F5FF" />
          <rect x="334" y="16" width="1" height="1" fill="#E4F5FF" />
          <rect x="2" y="1" width="1" height="1" fill="#0B3D20" />
          <rect x="88" y="1" width="2" height="1" fill="#0B3D20" />
          <rect x="92" y="1" width="1" height="1" fill="#0B3D20" />
          <rect x="179" y="1" width="1" height="1" fill="#0B3D20" />
          <rect x="269" y="1" width="1" height="1" fill="#0B3D20" />
          <rect x="358" y="1" width="2" height="1" fill="#0B3D20" />
          <rect x="3" y="2" width="4" height="1" fill="#0B3D20" />
          <rect x="84" y="2" width="4" height="1" fill="#0B3D20" />
          <rect x="93" y="2" width="4" height="1" fill="#0B3D20" />
          <rect x="174" y="2" width="3" height="1" fill="#0B3D20" />
          <rect x="184" y="2" width="3" height="1" fill="#0B3D20" />
          <rect x="264" y="2" width="3" height="1" fill="#0B3D20" />
          <rect x="274" y="2" width="3" height="1" fill="#0B3D20" />
          <rect x="354" y="2" width="4" height="1" fill="#0B3D20" />
          <rect x="7" y="3" width="2" height="1" fill="#0B3D20" />
          <rect x="11" y="3" width="1" height="1" fill="#0B3D20" />
          <rect x="79" y="3" width="2" height="1" fill="#0B3D20" />
          <rect x="83" y="3" width="1" height="1" fill="#0B3D20" />
          <rect x="97" y="3" width="2" height="1" fill="#0B3D20" />
          <rect x="101" y="3" width="1" height="1" fill="#0B3D20" />
          <rect x="169" y="3" width="2" height="1" fill="#0B3D20" />
          <rect x="173" y="3" width="1" height="1" fill="#0B3D20" />
          <rect x="187" y="3" width="2" height="1" fill="#0B3D20" />
          <rect x="191" y="3" width="1" height="1" fill="#0B3D20" />
          <rect x="259" y="3" width="2" height="1" fill="#0B3D20" />
          <rect x="263" y="3" width="1" height="1" fill="#0B3D20" />
          <rect x="277" y="3" width="2" height="1" fill="#0B3D20" />
          <rect x="281" y="3" width="1" height="1" fill="#0B3D20" />
          <rect x="349" y="3" width="2" height="1" fill="#0B3D20" />
          <rect x="353" y="3" width="1" height="1" fill="#0B3D20" />
          <rect x="0" y="4" width="3" height="1" fill="#0B3D20" />
          <rect x="12" y="4" width="6" height="1" fill="#0B3D20" />
          <rect x="74" y="4" width="5" height="1" fill="#0B3D20" />
          <rect x="88" y="4" width="5" height="1" fill="#0B3D20" />
          <rect x="102" y="4" width="6" height="1" fill="#0B3D20" />
          <rect x="164" y="4" width="5" height="1" fill="#0B3D20" />
          <rect x="179" y="4" width="3" height="1" fill="#0B3D20" />
          <rect x="192" y="4" width="6" height="1" fill="#0B3D20" />
          <rect x="254" y="4" width="5" height="1" fill="#0B3D20" />
          <rect x="269" y="4" width="3" height="1" fill="#0B3D20" />
          <rect x="282" y="4" width="6" height="1" fill="#0B3D20" />
          <rect x="344" y="4" width="5" height="1" fill="#0B3D20" />
          <rect x="358" y="4" width="2" height="1" fill="#0B3D20" />
          <rect x="3" y="5" width="4" height="1" fill="#0B3D20" />
          <rect x="20" y="5" width="6" height="1" fill="#0B3D20" />
          <rect x="65" y="5" width="3" height="1" fill="#0B3D20" />
          <rect x="69" y="5" width="3" height="1" fill="#0B3D20" />
          <rect x="84" y="5" width="3" height="1" fill="#0B3D20" />
          <rect x="93" y="5" width="4" height="1" fill="#0B3D20" />
          <rect x="110" y="5" width="4" height="1" fill="#0B3D20" />
          <rect x="115" y="5" width="1" height="1" fill="#0B3D20" />
          <rect x="155" y="5" width="7" height="1" fill="#0B3D20" />
          <rect x="174" y="5" width="3" height="1" fill="#0B3D20" />
          <rect x="183" y="5" width="4" height="1" fill="#0B3D20" />
          <rect x="200" y="5" width="6" height="1" fill="#0B3D20" />
          <rect x="245" y="5" width="7" height="1" fill="#0B3D20" />
          <rect x="264" y="5" width="3" height="1" fill="#0B3D20" />
          <rect x="273" y="5" width="4" height="1" fill="#0B3D20" />
          <rect x="290" y="5" width="5" height="1" fill="#0B3D20" />
          <rect x="335" y="5" width="7" height="1" fill="#0B3D20" />
          <rect x="354" y="5" width="3" height="1" fill="#0B3D20" />
          <rect x="7" y="6" width="5" height="1" fill="#0B3D20" />
          <rect x="26" y="6" width="1" height="1" fill="#0B3D20" />
          <rect x="29" y="6" width="7" height="1" fill="#0B3D20" />
          <rect x="38" y="6" width="7" height="1" fill="#0B3D20" />
          <rect x="47" y="6" width="7" height="1" fill="#0B3D20" />
          <rect x="56" y="6" width="7" height="1" fill="#0B3D20" />
          <rect x="79" y="6" width="5" height="1" fill="#0B3D20" />
          <rect x="97" y="6" width="5" height="1" fill="#0B3D20" />
          <rect x="116" y="6" width="1" height="1" fill="#0B3D20" />
          <rect x="119" y="6" width="7" height="1" fill="#0B3D20" />
          <rect x="128" y="6" width="7" height="1" fill="#0B3D20" />
          <rect x="137" y="6" width="3" height="1" fill="#0B3D20" />
          <rect x="141" y="6" width="3" height="1" fill="#0B3D20" />
          <rect x="146" y="6" width="7" height="1" fill="#0B3D20" />
          <rect x="169" y="6" width="5" height="1" fill="#0B3D20" />
          <rect x="187" y="6" width="5" height="1" fill="#0B3D20" />
          <rect x="206" y="6" width="1" height="1" fill="#0B3D20" />
          <rect x="209" y="6" width="7" height="1" fill="#0B3D20" />
          <rect x="218" y="6" width="6" height="1" fill="#0B3D20" />
          <rect x="227" y="6" width="7" height="1" fill="#0B3D20" />
          <rect x="236" y="6" width="7" height="1" fill="#0B3D20" />
          <rect x="259" y="6" width="5" height="1" fill="#0B3D20" />
          <rect x="277" y="6" width="5" height="1" fill="#0B3D20" />
          <rect x="296" y="6" width="1" height="1" fill="#0B3D20" />
          <rect x="299" y="6" width="7" height="1" fill="#0B3D20" />
          <rect x="308" y="6" width="7" height="1" fill="#0B3D20" />
          <rect x="317" y="6" width="7" height="1" fill="#0B3D20" />
          <rect x="326" y="6" width="7" height="1" fill="#0B3D20" />
          <rect x="349" y="6" width="5" height="1" fill="#0B3D20" />
          <rect x="13" y="7" width="5" height="1" fill="#0B3D20" />
          <rect x="73" y="7" width="6" height="1" fill="#0B3D20" />
          <rect x="103" y="7" width="5" height="1" fill="#0B3D20" />
          <rect x="163" y="7" width="6" height="1" fill="#0B3D20" />
          <rect x="193" y="7" width="5" height="1" fill="#0B3D20" />
          <rect x="253" y="7" width="6" height="1" fill="#0B3D20" />
          <rect x="283" y="7" width="5" height="1" fill="#0B3D20" />
          <rect x="343" y="7" width="6" height="1" fill="#0B3D20" />
          <rect x="18" y="8" width="8" height="1" fill="#0B3D20" />
          <rect x="65" y="8" width="3" height="1" fill="#0B3D20" />
          <rect x="69" y="8" width="3" height="1" fill="#0B3D20" />
          <rect x="108" y="8" width="6" height="1" fill="#0B3D20" />
          <rect x="115" y="8" width="1" height="1" fill="#0B3D20" />
          <rect x="155" y="8" width="7" height="1" fill="#0B3D20" />
          <rect x="198" y="8" width="8" height="1" fill="#0B3D20" />
          <rect x="245" y="8" width="7" height="1" fill="#0B3D20" />
          <rect x="288" y="8" width="7" height="1" fill="#0B3D20" />
          <rect x="335" y="8" width="7" height="1" fill="#0B3D20" />
          <rect x="26" y="9" width="1" height="1" fill="#0B3D20" />
          <rect x="28" y="9" width="14" height="1" fill="#0B3D20" />
          <rect x="43" y="9" width="2" height="1" fill="#0B3D20" />
          <rect x="46" y="9" width="11" height="1" fill="#0B3D20" />
          <rect x="58" y="9" width="7" height="1" fill="#0B3D20" />
          <rect x="116" y="9" width="1" height="1" fill="#0B3D20" />
          <rect x="118" y="9" width="14" height="1" fill="#0B3D20" />
          <rect x="133" y="9" width="2" height="1" fill="#0B3D20" />
          <rect x="136" y="9" width="4" height="1" fill="#0B3D20" />
          <rect x="141" y="9" width="6" height="1" fill="#0B3D20" />
          <rect x="148" y="9" width="7" height="1" fill="#0B3D20" />
          <rect x="206" y="9" width="1" height="1" fill="#0B3D20" />
          <rect x="208" y="9" width="14" height="1" fill="#0B3D20" />
          <rect x="223" y="9" width="1" height="1" fill="#0B3D20" />
          <rect x="226" y="9" width="11" height="1" fill="#0B3D20" />
          <rect x="238" y="9" width="7" height="1" fill="#0B3D20" />
          <rect x="296" y="9" width="1" height="1" fill="#0B3D20" />
          <rect x="298" y="9" width="14" height="1" fill="#0B3D20" />
          <rect x="313" y="9" width="2" height="1" fill="#0B3D20" />
          <rect x="316" y="9" width="11" height="1" fill="#0B3D20" />
          <rect x="328" y="9" width="6" height="1" fill="#0B3D20" />
          <rect x="45" y="10" width="1" height="1" fill="#0B3D20" />
          <rect x="135" y="10" width="1" height="1" fill="#0B3D20" />
          <rect x="315" y="10" width="1" height="1" fill="#0B3D20" />
          <rect x="177" y="1" width="2" height="1" fill="#D92626" />
          <rect x="182" y="1" width="2" height="1" fill="#D92626" />
          <rect x="267" y="1" width="2" height="1" fill="#D92626" />
          <rect x="272" y="1" width="2" height="1" fill="#D92626" />
          <rect x="177" y="2" width="3" height="1" fill="#D92626" />
          <rect x="181" y="2" width="3" height="1" fill="#D92626" />
          <rect x="267" y="2" width="3" height="1" fill="#D92626" />
          <rect x="271" y="2" width="3" height="1" fill="#D92626" />
          <rect x="177" y="3" width="7" height="1" fill="#D92626" />
          <rect x="267" y="3" width="7" height="1" fill="#D92626" />
          <rect x="66" y="10" width="5" height="1" fill="#D92626" />
          <rect x="223" y="10" width="1" height="1" fill="#D92626" />
          <rect x="225" y="10" width="1" height="1" fill="#D92626" />
          <rect x="66" y="11" width="1" height="1" fill="#D92626" />
          <rect x="68" y="11" width="3" height="1" fill="#D92626" />
          <rect x="67" y="12" width="3" height="1" fill="#D92626" />
          <rect x="223" y="12" width="1" height="1" fill="#D92626" />
          <rect x="66" y="13" width="2" height="1" fill="#D92626" />
          <rect x="69" y="13" width="2" height="1" fill="#D92626" />
          <rect x="66" y="14" width="5" height="1" fill="#D92626" />
          <rect x="223" y="14" width="1" height="1" fill="#D92626" />
          <rect x="223" y="16" width="1" height="1" fill="#D92626" />
          <rect x="0" y="2" width="1" height="1" fill="#2CA35A" />
          <rect x="90" y="2" width="1" height="1" fill="#2CA35A" />
          <rect x="3" y="3" width="1" height="1" fill="#2CA35A" />
          <rect x="6" y="3" width="1" height="1" fill="#2CA35A" />
          <rect x="84" y="3" width="1" height="1" fill="#2CA35A" />
          <rect x="87" y="3" width="1" height="1" fill="#2CA35A" />
          <rect x="93" y="3" width="1" height="1" fill="#2CA35A" />
          <rect x="96" y="3" width="1" height="1" fill="#2CA35A" />
          <rect x="174" y="3" width="1" height="1" fill="#2CA35A" />
          <rect x="186" y="3" width="1" height="1" fill="#2CA35A" />
          <rect x="264" y="3" width="1" height="1" fill="#2CA35A" />
          <rect x="276" y="3" width="1" height="1" fill="#2CA35A" />
          <rect x="354" y="3" width="1" height="1" fill="#2CA35A" />
          <rect x="357" y="3" width="1" height="1" fill="#2CA35A" />
          <rect x="9" y="4" width="1" height="1" fill="#2CA35A" />
          <rect x="81" y="4" width="1" height="1" fill="#2CA35A" />
          <rect x="99" y="4" width="1" height="1" fill="#2CA35A" />
          <rect x="171" y="4" width="1" height="1" fill="#2CA35A" />
          <rect x="189" y="4" width="1" height="1" fill="#2CA35A" />
          <rect x="261" y="4" width="1" height="1" fill="#2CA35A" />
          <rect x="279" y="4" width="1" height="1" fill="#2CA35A" />
          <rect x="351" y="4" width="1" height="1" fill="#2CA35A" />
          <rect x="12" y="5" width="1" height="1" fill="#2CA35A" />
          <rect x="15" y="5" width="1" height="1" fill="#2CA35A" />
          <rect x="75" y="5" width="1" height="1" fill="#2CA35A" />
          <rect x="78" y="5" width="1" height="1" fill="#2CA35A" />
          <rect x="102" y="5" width="1" height="1" fill="#2CA35A" />
          <rect x="105" y="5" width="1" height="1" fill="#2CA35A" />
          <rect x="165" y="5" width="1" height="1" fill="#2CA35A" />
          <rect x="168" y="5" width="1" height="1" fill="#2CA35A" />
          <rect x="192" y="5" width="1" height="1" fill="#2CA35A" />
          <rect x="195" y="5" width="1" height="1" fill="#2CA35A" />
          <rect x="255" y="5" width="1" height="1" fill="#2CA35A" />
          <rect x="258" y="5" width="1" height="1" fill="#2CA35A" />
          <rect x="282" y="5" width="1" height="1" fill="#2CA35A" />
          <rect x="285" y="5" width="1" height="1" fill="#2CA35A" />
          <rect x="345" y="5" width="1" height="1" fill="#2CA35A" />
          <rect x="348" y="5" width="1" height="1" fill="#2CA35A" />
          <rect x="18" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="21" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="24" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="66" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="69" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="72" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="108" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="111" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="156" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="159" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="162" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="198" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="201" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="204" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="246" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="249" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="252" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="288" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="291" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="294" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="336" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="339" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="342" y="6" width="1" height="1" fill="#2CA35A" />
          <rect x="27" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="30" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="33" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="36" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="39" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="42" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="48" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="51" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="54" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="57" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="60" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="63" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="117" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="120" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="123" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="126" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="129" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="132" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="138" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="141" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="144" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="147" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="150" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="153" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="207" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="210" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="213" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="216" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="219" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="222" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="228" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="231" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="234" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="237" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="240" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="243" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="297" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="300" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="303" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="306" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="309" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="312" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="318" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="321" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="324" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="327" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="330" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="333" y="7" width="1" height="1" fill="#2CA35A" />
          <rect x="45" y="8" width="1" height="1" fill="#2CA35A" />
          <rect x="135" y="8" width="1" height="1" fill="#2CA35A" />
          <rect x="225" y="8" width="1" height="1" fill="#2CA35A" />
          <rect x="315" y="8" width="1" height="1" fill="#2CA35A" />
          <rect x="293" y="11" width="1" height="1" fill="#2CA35A" />
          <rect x="295" y="11" width="3" height="1" fill="#2CA35A" />
          <rect x="293" y="12" width="1" height="1" fill="#2CA35A" />
          <rect x="295" y="12" width="3" height="1" fill="#2CA35A" />
          <rect x="293" y="13" width="5" height="1" fill="#2CA35A" />
          <rect x="293" y="14" width="3" height="1" fill="#2CA35A" />
          <rect x="297" y="14" width="1" height="1" fill="#2CA35A" />
          <rect x="293" y="15" width="5" height="1" fill="#2CA35A" />
          <rect x="1" y="2" width="2" height="1" fill="#186E3B" />
          <rect x="88" y="2" width="2" height="1" fill="#186E3B" />
          <rect x="91" y="2" width="2" height="1" fill="#186E3B" />
          <rect x="358" y="2" width="2" height="1" fill="#186E3B" />
          <rect x="0" y="3" width="3" height="1" fill="#186E3B" />
          <rect x="4" y="3" width="2" height="1" fill="#186E3B" />
          <rect x="85" y="3" width="2" height="1" fill="#186E3B" />
          <rect x="88" y="3" width="5" height="1" fill="#186E3B" />
          <rect x="94" y="3" width="2" height="1" fill="#186E3B" />
          <rect x="175" y="3" width="2" height="1" fill="#186E3B" />
          <rect x="184" y="3" width="2" height="1" fill="#186E3B" />
          <rect x="265" y="3" width="2" height="1" fill="#186E3B" />
          <rect x="274" y="3" width="2" height="1" fill="#186E3B" />
          <rect x="355" y="3" width="2" height="1" fill="#186E3B" />
          <rect x="358" y="3" width="2" height="1" fill="#186E3B" />
          <rect x="3" y="4" width="6" height="1" fill="#186E3B" />
          <rect x="10" y="4" width="2" height="1" fill="#186E3B" />
          <rect x="79" y="4" width="2" height="1" fill="#186E3B" />
          <rect x="82" y="4" width="6" height="1" fill="#186E3B" />
          <rect x="93" y="4" width="6" height="1" fill="#186E3B" />
          <rect x="100" y="4" width="2" height="1" fill="#186E3B" />
          <rect x="169" y="4" width="2" height="1" fill="#186E3B" />
          <rect x="172" y="4" width="6" height="1" fill="#186E3B" />
          <rect x="183" y="4" width="6" height="1" fill="#186E3B" />
          <rect x="190" y="4" width="2" height="1" fill="#186E3B" />
          <rect x="259" y="4" width="2" height="1" fill="#186E3B" />
          <rect x="262" y="4" width="6" height="1" fill="#186E3B" />
          <rect x="273" y="4" width="6" height="1" fill="#186E3B" />
          <rect x="280" y="4" width="2" height="1" fill="#186E3B" />
          <rect x="349" y="4" width="2" height="1" fill="#186E3B" />
          <rect x="352" y="4" width="6" height="1" fill="#186E3B" />
          <rect x="7" y="5" width="5" height="1" fill="#186E3B" />
          <rect x="13" y="5" width="2" height="1" fill="#186E3B" />
          <rect x="16" y="5" width="2" height="1" fill="#186E3B" />
          <rect x="73" y="5" width="2" height="1" fill="#186E3B" />
          <rect x="76" y="5" width="2" height="1" fill="#186E3B" />
          <rect x="79" y="5" width="5" height="1" fill="#186E3B" />
          <rect x="97" y="5" width="5" height="1" fill="#186E3B" />
          <rect x="103" y="5" width="2" height="1" fill="#186E3B" />
          <rect x="106" y="5" width="2" height="1" fill="#186E3B" />
          <rect x="163" y="5" width="2" height="1" fill="#186E3B" />
          <rect x="166" y="5" width="2" height="1" fill="#186E3B" />
          <rect x="169" y="5" width="5" height="1" fill="#186E3B" />
          <rect x="187" y="5" width="5" height="1" fill="#186E3B" />
          <rect x="193" y="5" width="2" height="1" fill="#186E3B" />
          <rect x="196" y="5" width="2" height="1" fill="#186E3B" />
          <rect x="253" y="5" width="2" height="1" fill="#186E3B" />
          <rect x="256" y="5" width="2" height="1" fill="#186E3B" />
          <rect x="259" y="5" width="5" height="1" fill="#186E3B" />
          <rect x="277" y="5" width="5" height="1" fill="#186E3B" />
          <rect x="283" y="5" width="2" height="1" fill="#186E3B" />
          <rect x="286" y="5" width="2" height="1" fill="#186E3B" />
          <rect x="343" y="5" width="2" height="1" fill="#186E3B" />
          <rect x="346" y="5" width="2" height="1" fill="#186E3B" />
          <rect x="349" y="5" width="5" height="1" fill="#186E3B" />
          <rect x="12" y="6" width="6" height="1" fill="#186E3B" />
          <rect x="19" y="6" width="2" height="1" fill="#186E3B" />
          <rect x="22" y="6" width="2" height="1" fill="#186E3B" />
          <rect x="25" y="6" width="1" height="1" fill="#186E3B" />
          <rect x="65" y="6" width="1" height="1" fill="#186E3B" />
          <rect x="67" y="6" width="1" height="1" fill="#186E3B" />
          <rect x="70" y="6" width="2" height="1" fill="#186E3B" />
          <rect x="73" y="6" width="6" height="1" fill="#186E3B" />
          <rect x="102" y="6" width="6" height="1" fill="#186E3B" />
          <rect x="109" y="6" width="2" height="1" fill="#186E3B" />
          <rect x="112" y="6" width="2" height="1" fill="#186E3B" />
          <rect x="115" y="6" width="1" height="1" fill="#186E3B" />
          <rect x="155" y="6" width="1" height="1" fill="#186E3B" />
          <rect x="157" y="6" width="2" height="1" fill="#186E3B" />
          <rect x="160" y="6" width="2" height="1" fill="#186E3B" />
          <rect x="163" y="6" width="6" height="1" fill="#186E3B" />
          <rect x="192" y="6" width="6" height="1" fill="#186E3B" />
          <rect x="199" y="6" width="2" height="1" fill="#186E3B" />
          <rect x="202" y="6" width="2" height="1" fill="#186E3B" />
          <rect x="205" y="6" width="1" height="1" fill="#186E3B" />
          <rect x="245" y="6" width="1" height="1" fill="#186E3B" />
          <rect x="247" y="6" width="2" height="1" fill="#186E3B" />
          <rect x="250" y="6" width="2" height="1" fill="#186E3B" />
          <rect x="253" y="6" width="6" height="1" fill="#186E3B" />
          <rect x="282" y="6" width="6" height="1" fill="#186E3B" />
          <rect x="289" y="6" width="2" height="1" fill="#186E3B" />
          <rect x="292" y="6" width="2" height="1" fill="#186E3B" />
          <rect x="335" y="6" width="1" height="1" fill="#186E3B" />
          <rect x="337" y="6" width="2" height="1" fill="#186E3B" />
          <rect x="340" y="6" width="2" height="1" fill="#186E3B" />
          <rect x="343" y="6" width="6" height="1" fill="#186E3B" />
          <rect x="18" y="7" width="9" height="1" fill="#186E3B" />
          <rect x="28" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="31" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="34" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="37" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="40" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="43" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="46" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="49" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="52" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="55" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="58" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="61" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="64" y="7" width="4" height="1" fill="#186E3B" />
          <rect x="69" y="7" width="4" height="1" fill="#186E3B" />
          <rect x="108" y="7" width="6" height="1" fill="#186E3B" />
          <rect x="115" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="118" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="121" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="124" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="127" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="130" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="133" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="136" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="139" y="7" width="1" height="1" fill="#186E3B" />
          <rect x="142" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="145" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="148" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="151" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="154" y="7" width="9" height="1" fill="#186E3B" />
          <rect x="198" y="7" width="9" height="1" fill="#186E3B" />
          <rect x="208" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="211" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="214" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="217" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="220" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="223" y="7" width="1" height="1" fill="#186E3B" />
          <rect x="226" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="229" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="232" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="235" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="238" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="241" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="244" y="7" width="9" height="1" fill="#186E3B" />
          <rect x="288" y="7" width="7" height="1" fill="#186E3B" />
          <rect x="296" y="7" width="1" height="1" fill="#186E3B" />
          <rect x="298" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="301" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="304" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="307" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="310" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="313" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="316" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="319" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="322" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="325" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="328" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="331" y="7" width="2" height="1" fill="#186E3B" />
          <rect x="335" y="7" width="8" height="1" fill="#186E3B" />
          <rect x="26" y="8" width="19" height="1" fill="#186E3B" />
          <rect x="46" y="8" width="19" height="1" fill="#186E3B" />
          <rect x="116" y="8" width="19" height="1" fill="#186E3B" />
          <rect x="136" y="8" width="4" height="1" fill="#186E3B" />
          <rect x="141" y="8" width="14" height="1" fill="#186E3B" />
          <rect x="206" y="8" width="18" height="1" fill="#186E3B" />
          <rect x="226" y="8" width="19" height="1" fill="#186E3B" />
          <rect x="296" y="8" width="19" height="1" fill="#186E3B" />
          <rect x="316" y="8" width="18" height="1" fill="#186E3B" />
          <rect x="45" y="9" width="1" height="1" fill="#186E3B" />
          <rect x="135" y="9" width="1" height="1" fill="#186E3B" />
          <rect x="225" y="9" width="1" height="1" fill="#186E3B" />
          <rect x="315" y="9" width="1" height="1" fill="#186E3B" />
          <rect x="180" y="2" width="1" height="1" fill="#FF8585" />
          <rect x="270" y="2" width="1" height="1" fill="#FF8585" />
          <rect x="67" y="11" width="1" height="1" fill="#FF8585" />
          <rect x="68" y="4" width="1" height="1" fill="#E8C455" />
          <rect x="334" y="4" width="1" height="1" fill="#E8C455" />
          <rect x="68" y="5" width="1" height="1" fill="#E8C455" />
          <rect x="114" y="5" width="1" height="1" fill="#E8C455" />
          <rect x="140" y="5" width="1" height="1" fill="#E8C455" />
          <rect x="224" y="5" width="1" height="1" fill="#E8C455" />
          <rect x="295" y="5" width="1" height="1" fill="#E8C455" />
          <rect x="334" y="5" width="1" height="1" fill="#E8C455" />
          <rect x="68" y="6" width="1" height="1" fill="#E8C455" />
          <rect x="114" y="6" width="1" height="1" fill="#E8C455" />
          <rect x="140" y="6" width="1" height="1" fill="#E8C455" />
          <rect x="224" y="6" width="1" height="1" fill="#E8C455" />
          <rect x="295" y="6" width="1" height="1" fill="#E8C455" />
          <rect x="334" y="6" width="1" height="1" fill="#E8C455" />
          <rect x="68" y="7" width="1" height="1" fill="#E8C455" />
          <rect x="114" y="7" width="1" height="1" fill="#E8C455" />
          <rect x="140" y="7" width="1" height="1" fill="#E8C455" />
          <rect x="224" y="7" width="1" height="1" fill="#E8C455" />
          <rect x="295" y="7" width="1" height="1" fill="#E8C455" />
          <rect x="334" y="7" width="1" height="1" fill="#E8C455" />
          <rect x="68" y="8" width="1" height="1" fill="#E8C455" />
          <rect x="114" y="8" width="1" height="1" fill="#E8C455" />
          <rect x="140" y="8" width="1" height="1" fill="#E8C455" />
          <rect x="224" y="8" width="1" height="1" fill="#E8C455" />
          <rect x="295" y="8" width="1" height="1" fill="#E8C455" />
          <rect x="334" y="8" width="1" height="1" fill="#E8C455" />
          <rect x="114" y="9" width="1" height="1" fill="#E8C455" />
          <rect x="140" y="9" width="1" height="1" fill="#E8C455" />
          <rect x="224" y="9" width="1" height="1" fill="#E8C455" />
          <rect x="295" y="9" width="1" height="1" fill="#E8C455" />
          <rect x="334" y="9" width="1" height="1" fill="#E8C455" />
          <rect x="114" y="10" width="1" height="1" fill="#E8C455" />
          <rect x="178" y="4" width="1" height="1" fill="#B81D1D" />
          <rect x="182" y="4" width="1" height="1" fill="#B81D1D" />
          <rect x="268" y="4" width="1" height="1" fill="#B81D1D" />
          <rect x="272" y="4" width="1" height="1" fill="#B81D1D" />
          <rect x="178" y="5" width="1" height="1" fill="#B81D1D" />
          <rect x="182" y="5" width="1" height="1" fill="#B81D1D" />
          <rect x="268" y="5" width="1" height="1" fill="#B81D1D" />
          <rect x="272" y="5" width="1" height="1" fill="#B81D1D" />
          <rect x="177" y="6" width="1" height="1" fill="#B81D1D" />
          <rect x="183" y="6" width="1" height="1" fill="#B81D1D" />
          <rect x="267" y="6" width="1" height="1" fill="#B81D1D" />
          <rect x="273" y="6" width="1" height="1" fill="#B81D1D" />
          <rect x="87" y="5" width="1" height="1" fill="#1A261F" />
          <rect x="177" y="5" width="1" height="1" fill="#1A261F" />
          <rect x="267" y="5" width="1" height="1" fill="#1A261F" />
          <rect x="357" y="5" width="1" height="1" fill="#1A261F" />
          <rect x="12" y="7" width="1" height="1" fill="#1A261F" />
          <rect x="102" y="7" width="1" height="1" fill="#1A261F" />
          <rect x="192" y="7" width="1" height="1" fill="#1A261F" />
          <rect x="282" y="7" width="1" height="1" fill="#1A261F" />
          <rect x="72" y="8" width="1" height="1" fill="#1A261F" />
          <rect x="162" y="8" width="1" height="1" fill="#1A261F" />
          <rect x="252" y="8" width="1" height="1" fill="#1A261F" />
          <rect x="342" y="8" width="1" height="1" fill="#1A261F" />
          <rect x="27" y="9" width="1" height="1" fill="#1A261F" />
          <rect x="42" y="9" width="1" height="1" fill="#1A261F" />
          <rect x="57" y="9" width="1" height="1" fill="#1A261F" />
          <rect x="117" y="9" width="1" height="1" fill="#1A261F" />
          <rect x="132" y="9" width="1" height="1" fill="#1A261F" />
          <rect x="147" y="9" width="1" height="1" fill="#1A261F" />
          <rect x="207" y="9" width="1" height="1" fill="#1A261F" />
          <rect x="222" y="9" width="1" height="1" fill="#1A261F" />
          <rect x="237" y="9" width="1" height="1" fill="#1A261F" />
          <rect x="297" y="9" width="1" height="1" fill="#1A261F" />
          <rect x="312" y="9" width="1" height="1" fill="#1A261F" />
          <rect x="327" y="9" width="1" height="1" fill="#1A261F" />
          <rect x="67" y="9" width="3" height="1" fill="#D9D9D9" />
          <rect x="139" y="10" width="3" height="1" fill="#D9D9D9" />
          <rect x="294" y="10" width="3" height="1" fill="#D9D9D9" />
          <rect x="224" y="10" width="1" height="1" fill="#FFFFFF" />
          <rect x="223" y="11" width="1" height="1" fill="#FFFFFF" />
          <rect x="225" y="11" width="1" height="1" fill="#FFFFFF" />
          <rect x="294" y="11" width="1" height="1" fill="#FFFFFF" />
          <rect x="140" y="12" width="1" height="1" fill="#FFFFFF" />
          <rect x="114" y="13" width="1" height="1" fill="#FFFFFF" />
          <rect x="139" y="13" width="3" height="1" fill="#FFFFFF" />
          <rect x="223" y="13" width="1" height="1" fill="#FFFFFF" />
          <rect x="140" y="14" width="1" height="1" fill="#FFFFFF" />
          <rect x="223" y="15" width="1" height="1" fill="#FFFFFF" />
          <rect x="223" y="17" width="1" height="1" fill="#FFFFFF" />
          <rect x="114" y="11" width="1" height="1" fill="#FFD426" />
          <rect x="66" y="12" width="1" height="1" fill="#FFD426" />
          <rect x="70" y="12" width="1" height="1" fill="#FFD426" />
          <rect x="112" y="12" width="5" height="1" fill="#FFD426" />
          <rect x="294" y="12" width="1" height="1" fill="#FFD426" />
          <rect x="68" y="13" width="1" height="1" fill="#FFD426" />
          <rect x="112" y="13" width="2" height="1" fill="#FFD426" />
          <rect x="115" y="13" width="2" height="1" fill="#FFD426" />
          <rect x="113" y="14" width="3" height="1" fill="#FFD426" />
          <rect x="296" y="14" width="1" height="1" fill="#FFD426" />
          <rect x="113" y="15" width="3" height="1" fill="#FFD426" />
          <rect x="112" y="16" width="1" height="1" fill="#FFD426" />
          <rect x="116" y="16" width="1" height="1" fill="#FFD426" />
          <rect x="138" y="11" width="5" height="1" fill="#1F62D4" />
          <rect x="138" y="12" width="2" height="1" fill="#1F62D4" />
          <rect x="141" y="12" width="2" height="1" fill="#1F62D4" />
          <rect x="138" y="13" width="1" height="1" fill="#1F62D4" />
          <rect x="142" y="13" width="1" height="1" fill="#1F62D4" />
          <rect x="138" y="14" width="2" height="1" fill="#1F62D4" />
          <rect x="141" y="14" width="2" height="1" fill="#1F62D4" />
          <rect x="138" y="15" width="5" height="1" fill="#1F62D4" />
          <rect x="334" y="13" width="1" height="1" fill="#38D6FF" />
          <g className="ny-bulb ny-bulb-a">
            <rect x="11" y="7" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="191" y="7" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="11" y="8" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="191" y="8" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="11" y="9" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="191" y="9" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="101" y="7" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="281" y="7" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="101" y="8" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="281" y="8" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="101" y="9" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="281" y="9" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="56" y="9" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="236" y="9" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="56" y="10" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="236" y="10" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="56" y="11" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="236" y="11" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="146" y="9" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="326" y="9" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="146" y="10" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="326" y="10" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="146" y="11" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="326" y="11" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="12" y="8" width="1" height="1" fill="#FFE0DE" />
            <rect x="192" y="8" width="1" height="1" fill="#FFE0DE" />
            <rect x="102" y="8" width="1" height="1" fill="#FFF9D6" />
            <rect x="282" y="8" width="1" height="1" fill="#FFF9D6" />
            <rect x="57" y="10" width="1" height="1" fill="#FFD1E8" />
            <rect x="237" y="10" width="1" height="1" fill="#FFD1E8" />
            <rect x="147" y="10" width="1" height="1" fill="#C7F3FF" />
            <rect x="327" y="10" width="1" height="1" fill="#C7F3FF" />
          </g>
          <g className="ny-bulb ny-bulb-b">
            <rect x="71" y="8" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="251" y="8" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="71" y="9" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="251" y="9" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="71" y="10" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="251" y="10" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="161" y="8" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="341" y="8" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="161" y="9" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="341" y="9" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="161" y="10" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="341" y="10" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="26" y="9" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="206" y="9" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="26" y="10" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="206" y="10" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="26" y="11" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="206" y="11" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="116" y="9" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="296" y="9" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="116" y="10" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="296" y="10" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="116" y="11" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="296" y="11" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="72" y="9" width="1" height="1" fill="#FFE0DE" />
            <rect x="252" y="9" width="1" height="1" fill="#FFE0DE" />
            <rect x="162" y="9" width="1" height="1" fill="#FFF9D6" />
            <rect x="342" y="9" width="1" height="1" fill="#FFF9D6" />
            <rect x="27" y="10" width="1" height="1" fill="#C7F3FF" />
            <rect x="207" y="10" width="1" height="1" fill="#C7F3FF" />
            <rect x="117" y="10" width="1" height="1" fill="#FFD1E8" />
            <rect x="297" y="10" width="1" height="1" fill="#FFD1E8" />
          </g>
          <g className="ny-bulb ny-bulb-c">
            <rect x="86" y="5" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="266" y="5" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="86" y="6" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="266" y="6" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="86" y="7" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="266" y="7" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="176" y="5" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="356" y="5" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="176" y="6" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="356" y="6" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="176" y="7" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="356" y="7" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="41" y="9" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="221" y="9" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="41" y="10" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="221" y="10" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="41" y="11" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="221" y="11" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="131" y="9" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="311" y="9" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="131" y="10" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="311" y="10" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="131" y="11" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="311" y="11" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="87" y="6" width="1" height="1" fill="#C7F3FF" />
            <rect x="267" y="6" width="1" height="1" fill="#C7F3FF" />
            <rect x="177" y="6" width="1" height="1" fill="#FFD1E8" />
            <rect x="357" y="6" width="1" height="1" fill="#FFD1E8" />
            <rect x="42" y="10" width="1" height="1" fill="#FFF9D6" />
            <rect x="222" y="10" width="1" height="1" fill="#FFF9D6" />
            <rect x="132" y="10" width="1" height="1" fill="#FFE0DE" />
            <rect x="312" y="10" width="1" height="1" fill="#FFE0DE" />
          </g>
        </svg>
	);
}

export function HolidayGarland() {
	const { holiday } = useOsAppearance();
	const canvasRef = useRef<HTMLCanvasElement | null>(null);

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const controller = mountSnowCanvas(canvas, holiday === 'on');
		return () => controller.dispose();
	}, [holiday]);

	return (
		<>
			<div className="ny-scene" id="ny-scene" aria-hidden="true">
				<div className="ny-garland">
					<GarlandSvg />
				</div>
			</div>
			<canvas ref={canvasRef} className="snow-canvas" id="snow-canvas" aria-hidden="true" />
		</>
	);
}

export default function HolidayScene() {
	const { announce, holiday } = useOsAppearance();
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const snowRef = useRef<SnowController | null>(null);
	const waveTimerRef = useRef(0);
	const [waving, setWaving] = useState(false);
	const [treeMode, setTreeMode] = useState<TreeMode>('twinkle');

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const controller = mountSnowCanvas(canvas, holiday === 'on');
		snowRef.current = controller;
		return () => {
			snowRef.current = null;
			controller.dispose();
		};
	}, [holiday]);

	useEffect(() => {
		return () => {
			window.clearTimeout(waveTimerRef.current);
		};
	}, []);

	const waveSnowman = (el: HTMLButtonElement) => {
		setWaving(false);
		void el.offsetWidth;
		setWaving(true);
		window.clearTimeout(waveTimerRef.current);
		waveTimerRef.current = window.setTimeout(() => {
			setWaving(false);
		}, 900);
		const rect = el.getBoundingClientRect();
		snowRef.current?.burst(rect.left + rect.width * 0.56, rect.top + rect.height * 0.24);
		announce('Снеговик машет тебе!');
	};

	const cycleTree = () => {
		setTreeMode(prev => {
			const next = TREE_MODES[(TREE_MODES.indexOf(prev) + 1) % TREE_MODES.length];
			announce(TREE_MODE_LABELS[next]);
			return next;
		});
	};

	return (
		<>
			<div className="ny-scene" id="ny-scene">
				<div className="ny-garland" aria-hidden="true">
					<GarlandSvg />
				</div>

				<div className="ny-snowdrifts" aria-hidden="true">
					<svg className="ny-drifts-svg" viewBox="0 0 360 21" preserveAspectRatio="none" shapeRendering="crispEdges" aria-hidden="true">
          <g className="ny-drift-back">
            <rect x="322" y="3" width="38" height="1" />
            <rect x="307" y="4" width="53" height="1" />
            <rect x="296" y="5" width="64" height="1" />
            <rect x="286" y="6" width="74" height="1" />
            <rect x="277" y="7" width="83" height="1" />
            <rect x="268" y="8" width="92" height="1" />
            <rect x="257" y="9" width="103" height="1" />
            <rect x="243" y="10" width="117" height="1" />
            <rect x="185" y="11" width="175" height="1" />
            <rect x="164" y="12" width="196" height="1" />
            <rect x="151" y="13" width="209" height="1" />
            <rect x="11" y="14" width="49" height="1" />
            <rect x="139" y="14" width="221" height="1" />
            <rect x="0" y="15" width="81" height="1" />
            <rect x="127" y="15" width="233" height="1" />
            <rect x="0" y="16" width="360" height="1" />
            <rect x="0" y="17" width="360" height="1" />
            <rect x="0" y="18" width="360" height="1" />
            <rect x="0" y="19" width="360" height="1" />
            <rect x="0" y="20" width="360" height="1" />
          </g>
          <g className="ny-drift-front">
            <rect x="352" y="7" width="8" height="1" />
            <rect x="322" y="8" width="38" height="1" />
            <rect x="304" y="9" width="56" height="1" />
            <rect x="291" y="10" width="69" height="1" />
            <rect x="278" y="11" width="82" height="1" />
            <rect x="266" y="12" width="94" height="1" />
            <rect x="251" y="13" width="109" height="1" />
            <rect x="225" y="14" width="135" height="1" />
            <rect x="178" y="15" width="182" height="1" />
            <rect x="157" y="16" width="203" height="1" />
            <rect x="20" y="17" width="31" height="1" />
            <rect x="140" y="17" width="220" height="1" />
            <rect x="0" y="18" width="89" height="1" />
            <rect x="121" y="18" width="239" height="1" />
            <rect x="0" y="19" width="360" height="1" />
            <rect x="0" y="20" width="360" height="1" />
          </g>
          <g className="ny-drift-rim">
            <rect x="352" y="7" width="8" height="1" />
            <rect x="322" y="8" width="38" height="1" />
            <rect x="304" y="9" width="48" height="1" />
            <rect x="291" y="10" width="31" height="1" />
            <rect x="278" y="11" width="26" height="1" />
            <rect x="266" y="12" width="25" height="1" />
            <rect x="251" y="13" width="27" height="1" />
            <rect x="225" y="14" width="41" height="1" />
            <rect x="178" y="15" width="73" height="1" />
            <rect x="157" y="16" width="68" height="1" />
            <rect x="20" y="17" width="31" height="1" />
            <rect x="140" y="17" width="38" height="1" />
            <rect x="0" y="18" width="89" height="1" />
            <rect x="121" y="18" width="36" height="1" />
            <rect x="0" y="19" width="20" height="1" />
            <rect x="51" y="19" width="89" height="1" />
            <rect x="89" y="20" width="32" height="1" />
          </g>
        </svg>
				</div>

				<button
					type="button"
					className="ny-prop ny-snowman"
					id="ny-snowman"
					data-waving={waving ? 'true' : 'false'}
					aria-label="Снеговик: нажми, чтобы он помахал и подбросил снежок"
					title="Снеговик · нажми, чтобы помахать!"
					onClick={event => waveSnowman(event.currentTarget)}
				>
					<svg viewBox="0 0 36 48" className="ny-snowman-svg" shapeRendering="crispEdges" aria-hidden="true">
          <g className="ny-shadow">
            <rect x="14" y="43" width="9" height="1" />
            <rect x="9" y="44" width="19" height="1" />
            <rect x="7" y="45" width="23" height="1" />
            <rect x="9" y="46" width="19" height="1" />
            <rect x="14" y="47" width="9" height="1" />
          </g>
          <rect x="14" y="2" width="4" height="1" fill="#F2FAFF" />
          <rect x="19" y="2" width="4" height="1" fill="#F2FAFF" />
          <rect x="14" y="3" width="9" height="1" fill="#1A2230" />
          <rect x="14" y="4" width="1" height="1" fill="#1A2230" />
          <rect x="17" y="4" width="6" height="1" fill="#1A2230" />
          <rect x="14" y="5" width="1" height="1" fill="#1A2230" />
          <rect x="17" y="5" width="6" height="1" fill="#1A2230" />
          <rect x="14" y="6" width="1" height="1" fill="#1A2230" />
          <rect x="17" y="6" width="6" height="1" fill="#1A2230" />
          <rect x="14" y="7" width="1" height="1" fill="#1A2230" />
          <rect x="17" y="7" width="4" height="1" fill="#1A2230" />
          <rect x="18" y="8" width="1" height="1" fill="#1A2230" />
          <rect x="18" y="9" width="1" height="1" fill="#1A2230" />
          <rect x="12" y="10" width="13" height="1" fill="#1A2230" />
          <rect x="12" y="11" width="13" height="1" fill="#1A2230" />
          <rect x="15" y="4" width="2" height="1" fill="#374661" />
          <rect x="15" y="5" width="2" height="1" fill="#374661" />
          <rect x="15" y="6" width="2" height="1" fill="#374661" />
          <rect x="15" y="7" width="2" height="1" fill="#374661" />
          <rect x="21" y="7" width="1" height="1" fill="#1F9D45" />
          <rect x="23" y="7" width="1" height="1" fill="#1F9D45" />
          <rect x="22" y="8" width="1" height="1" fill="#1F9D45" />
          <rect x="22" y="7" width="1" height="1" fill="#D92626" />
          <rect x="14" y="8" width="3" height="1" fill="#D92626" />
          <rect x="20" y="8" width="2" height="1" fill="#D92626" />
          <rect x="14" y="9" width="3" height="1" fill="#D92626" />
          <rect x="20" y="9" width="3" height="1" fill="#D92626" />
          <rect x="13" y="19" width="2" height="1" fill="#D92626" />
          <rect x="16" y="19" width="3" height="1" fill="#D92626" />
          <rect x="20" y="19" width="2" height="1" fill="#D92626" />
          <rect x="23" y="19" width="1" height="1" fill="#D92626" />
          <rect x="13" y="20" width="2" height="1" fill="#D92626" />
          <rect x="16" y="20" width="3" height="1" fill="#D92626" />
          <rect x="20" y="20" width="2" height="1" fill="#D92626" />
          <rect x="23" y="20" width="1" height="1" fill="#D92626" />
          <rect x="13" y="21" width="2" height="1" fill="#D92626" />
          <rect x="16" y="21" width="3" height="1" fill="#D92626" />
          <rect x="20" y="21" width="2" height="1" fill="#D92626" />
          <rect x="23" y="21" width="1" height="1" fill="#D92626" />
          <rect x="20" y="22" width="3" height="1" fill="#D92626" />
          <rect x="20" y="24" width="3" height="1" fill="#D92626" />
          <rect x="20" y="25" width="3" height="1" fill="#D92626" />
          <rect x="20" y="27" width="3" height="1" fill="#D92626" />
          <rect x="20" y="28" width="3" height="1" fill="#D92626" />
          <rect x="17" y="8" width="1" height="1" fill="#FFD426" />
          <rect x="19" y="8" width="1" height="1" fill="#FFD426" />
          <rect x="17" y="9" width="1" height="1" fill="#FFD426" />
          <rect x="19" y="9" width="1" height="1" fill="#FFD426" />
          <rect x="15" y="19" width="1" height="1" fill="#FFD426" />
          <rect x="19" y="19" width="1" height="1" fill="#FFD426" />
          <rect x="22" y="19" width="1" height="1" fill="#FFD426" />
          <rect x="15" y="20" width="1" height="1" fill="#FFD426" />
          <rect x="19" y="20" width="1" height="1" fill="#FFD426" />
          <rect x="22" y="20" width="1" height="1" fill="#FFD426" />
          <rect x="15" y="21" width="1" height="1" fill="#FFD426" />
          <rect x="19" y="21" width="1" height="1" fill="#FFD426" />
          <rect x="22" y="21" width="1" height="1" fill="#FFD426" />
          <rect x="20" y="23" width="3" height="1" fill="#FFD426" />
          <rect x="20" y="26" width="3" height="1" fill="#FFD426" />
          <rect x="20" y="29" width="1" height="1" fill="#FFD426" />
          <rect x="22" y="29" width="1" height="1" fill="#FFD426" />
          <rect x="14" y="12" width="2" height="1" fill="#1D3647" />
          <rect x="21" y="12" width="2" height="1" fill="#1D3647" />
          <rect x="14" y="13" width="1" height="1" fill="#1D3647" />
          <rect x="22" y="13" width="1" height="1" fill="#1D3647" />
          <rect x="13" y="14" width="1" height="1" fill="#1D3647" />
          <rect x="23" y="14" width="1" height="1" fill="#1D3647" />
          <rect x="13" y="15" width="1" height="1" fill="#1D3647" />
          <rect x="13" y="16" width="1" height="1" fill="#1D3647" />
          <rect x="23" y="16" width="1" height="1" fill="#1D3647" />
          <rect x="14" y="17" width="1" height="1" fill="#1D3647" />
          <rect x="22" y="17" width="1" height="1" fill="#1D3647" />
          <rect x="14" y="18" width="2" height="1" fill="#1D3647" />
          <rect x="21" y="18" width="2" height="1" fill="#1D3647" />
          <rect x="13" y="22" width="1" height="1" fill="#1D3647" />
          <rect x="23" y="22" width="1" height="1" fill="#1D3647" />
          <rect x="12" y="23" width="1" height="1" fill="#1D3647" />
          <rect x="24" y="23" width="1" height="1" fill="#1D3647" />
          <rect x="12" y="24" width="1" height="1" fill="#1D3647" />
          <rect x="24" y="24" width="1" height="1" fill="#1D3647" />
          <rect x="12" y="25" width="1" height="1" fill="#1D3647" />
          <rect x="24" y="25" width="1" height="1" fill="#1D3647" />
          <rect x="12" y="26" width="1" height="1" fill="#1D3647" />
          <rect x="24" y="26" width="1" height="1" fill="#1D3647" />
          <rect x="12" y="27" width="1" height="1" fill="#1D3647" />
          <rect x="24" y="27" width="1" height="1" fill="#1D3647" />
          <rect x="13" y="28" width="1" height="1" fill="#1D3647" />
          <rect x="23" y="28" width="1" height="1" fill="#1D3647" />
          <rect x="13" y="29" width="1" height="1" fill="#1D3647" />
          <rect x="23" y="29" width="1" height="1" fill="#1D3647" />
          <rect x="12" y="30" width="5" height="1" fill="#1D3647" />
          <rect x="20" y="30" width="5" height="1" fill="#1D3647" />
          <rect x="11" y="31" width="1" height="1" fill="#1D3647" />
          <rect x="17" y="31" width="1" height="1" fill="#1D3647" />
          <rect x="19" y="31" width="1" height="1" fill="#1D3647" />
          <rect x="25" y="31" width="1" height="1" fill="#1D3647" />
          <rect x="11" y="32" width="1" height="1" fill="#1D3647" />
          <rect x="25" y="32" width="1" height="1" fill="#1D3647" />
          <rect x="10" y="33" width="1" height="1" fill="#1D3647" />
          <rect x="26" y="33" width="1" height="1" fill="#1D3647" />
          <rect x="10" y="34" width="1" height="1" fill="#1D3647" />
          <rect x="26" y="34" width="1" height="1" fill="#1D3647" />
          <rect x="10" y="35" width="1" height="1" fill="#1D3647" />
          <rect x="26" y="35" width="1" height="1" fill="#1D3647" />
          <rect x="9" y="36" width="1" height="1" fill="#1D3647" />
          <rect x="27" y="36" width="1" height="1" fill="#1D3647" />
          <rect x="10" y="37" width="1" height="1" fill="#1D3647" />
          <rect x="26" y="37" width="1" height="1" fill="#1D3647" />
          <rect x="10" y="38" width="1" height="1" fill="#1D3647" />
          <rect x="26" y="38" width="1" height="1" fill="#1D3647" />
          <rect x="10" y="39" width="1" height="1" fill="#1D3647" />
          <rect x="26" y="39" width="1" height="1" fill="#1D3647" />
          <rect x="11" y="40" width="1" height="1" fill="#1D3647" />
          <rect x="25" y="40" width="1" height="1" fill="#1D3647" />
          <rect x="11" y="41" width="1" height="1" fill="#1D3647" />
          <rect x="25" y="41" width="1" height="1" fill="#1D3647" />
          <rect x="12" y="42" width="2" height="1" fill="#1D3647" />
          <rect x="23" y="42" width="2" height="1" fill="#1D3647" />
          <rect x="14" y="43" width="3" height="1" fill="#1D3647" />
          <rect x="20" y="43" width="3" height="1" fill="#1D3647" />
          <rect x="17" y="44" width="3" height="1" fill="#1D3647" />
          <rect x="16" y="12" width="5" height="1" fill="#FFFFFF" />
          <rect x="15" y="13" width="1" height="1" fill="#FFFFFF" />
          <rect x="17" y="13" width="3" height="1" fill="#FFFFFF" />
          <rect x="21" y="13" width="1" height="1" fill="#FFFFFF" />
          <rect x="14" y="14" width="4" height="1" fill="#FFFFFF" />
          <rect x="14" y="15" width="1" height="1" fill="#FFFFFF" />
          <rect x="16" y="15" width="2" height="1" fill="#FFFFFF" />
          <rect x="14" y="16" width="6" height="1" fill="#FFFFFF" />
          <rect x="15" y="17" width="1" height="1" fill="#FFFFFF" />
          <rect x="16" y="18" width="4" height="1" fill="#FFFFFF" />
          <rect x="14" y="22" width="6" height="1" fill="#FFFFFF" />
          <rect x="13" y="23" width="7" height="1" fill="#FFFFFF" />
          <rect x="13" y="24" width="7" height="1" fill="#FFFFFF" />
          <rect x="13" y="25" width="5" height="1" fill="#FFFFFF" />
          <rect x="19" y="25" width="1" height="1" fill="#FFFFFF" />
          <rect x="13" y="26" width="7" height="1" fill="#FFFFFF" />
          <rect x="13" y="27" width="7" height="1" fill="#FFFFFF" />
          <rect x="14" y="28" width="4" height="1" fill="#FFFFFF" />
          <rect x="19" y="28" width="1" height="1" fill="#FFFFFF" />
          <rect x="14" y="29" width="6" height="1" fill="#FFFFFF" />
          <rect x="17" y="30" width="3" height="1" fill="#FFFFFF" />
          <rect x="12" y="31" width="5" height="1" fill="#FFFFFF" />
          <rect x="20" y="31" width="5" height="1" fill="#FFFFFF" />
          <rect x="12" y="32" width="13" height="1" fill="#FFFFFF" />
          <rect x="11" y="33" width="15" height="1" fill="#FFFFFF" />
          <rect x="11" y="34" width="10" height="1" fill="#FFFFFF" />
          <rect x="11" y="35" width="10" height="1" fill="#FFFFFF" />
          <rect x="10" y="36" width="11" height="1" fill="#FFFFFF" />
          <rect x="11" y="37" width="10" height="1" fill="#FFFFFF" />
          <rect x="11" y="38" width="10" height="1" fill="#FFFFFF" />
          <rect x="11" y="39" width="10" height="1" fill="#FFFFFF" />
          <rect x="12" y="40" width="9" height="1" fill="#FFFFFF" />
          <rect x="12" y="41" width="9" height="1" fill="#FFFFFF" />
          <rect x="14" y="42" width="7" height="1" fill="#FFFFFF" />
          <rect x="17" y="43" width="3" height="1" fill="#FFFFFF" />
          <rect x="16" y="13" width="1" height="1" fill="#151C26" />
          <rect x="20" y="13" width="1" height="1" fill="#151C26" />
          <rect x="20" y="16" width="1" height="1" fill="#151C26" />
          <rect x="16" y="17" width="4" height="1" fill="#151C26" />
          <rect x="18" y="25" width="1" height="1" fill="#151C26" />
          <rect x="18" y="28" width="1" height="1" fill="#151C26" />
          <rect x="18" y="31" width="1" height="1" fill="#151C26" />
          <rect x="18" y="14" width="1" height="1" fill="#FF7B1C" />
          <rect x="20" y="14" width="3" height="1" fill="#FF7B1C" />
          <rect x="18" y="15" width="6" height="1" fill="#FF7B1C" />
          <rect x="19" y="14" width="1" height="1" fill="#FFC278" />
          <rect x="15" y="15" width="1" height="1" fill="#FF94A4" />
          <rect x="21" y="16" width="2" height="1" fill="#CFE6F7" />
          <rect x="20" y="17" width="2" height="1" fill="#CFE6F7" />
          <rect x="20" y="18" width="1" height="1" fill="#CFE6F7" />
          <rect x="23" y="23" width="1" height="1" fill="#CFE6F7" />
          <rect x="23" y="24" width="1" height="1" fill="#CFE6F7" />
          <rect x="23" y="25" width="1" height="1" fill="#CFE6F7" />
          <rect x="23" y="26" width="1" height="1" fill="#CFE6F7" />
          <rect x="23" y="27" width="1" height="1" fill="#CFE6F7" />
          <rect x="21" y="29" width="1" height="1" fill="#CFE6F7" />
          <rect x="21" y="34" width="5" height="1" fill="#CFE6F7" />
          <rect x="21" y="35" width="5" height="1" fill="#CFE6F7" />
          <rect x="21" y="36" width="6" height="1" fill="#CFE6F7" />
          <rect x="21" y="37" width="5" height="1" fill="#CFE6F7" />
          <rect x="21" y="38" width="5" height="1" fill="#CFE6F7" />
          <rect x="21" y="39" width="5" height="1" fill="#CFE6F7" />
          <rect x="21" y="40" width="4" height="1" fill="#CFE6F7" />
          <rect x="21" y="41" width="4" height="1" fill="#CFE6F7" />
          <rect x="21" y="42" width="2" height="1" fill="#CFE6F7" />
          <rect x="5" y="21" width="1" height="1" fill="#6B3E1E" />
          <rect x="6" y="22" width="2" height="1" fill="#6B3E1E" />
          <rect x="6" y="23" width="2" height="1" fill="#6B3E1E" />
          <rect x="5" y="24" width="1" height="1" fill="#6B3E1E" />
          <rect x="8" y="24" width="2" height="1" fill="#6B3E1E" />
          <rect x="10" y="25" width="2" height="1" fill="#6B3E1E" />
          <g className="ny-snowman-arm">
            <rect x="29" y="18" width="1" height="1" fill="#6B3E1E" />
            <rect x="31" y="18" width="1" height="1" fill="#6B3E1E" />
            <rect x="28" y="19" width="1" height="1" fill="#6B3E1E" />
            <rect x="30" y="19" width="1" height="1" fill="#6B3E1E" />
            <rect x="29" y="20" width="1" height="1" fill="#6B3E1E" />
            <rect x="28" y="21" width="4" height="1" fill="#6B3E1E" />
            <rect x="27" y="22" width="1" height="1" fill="#6B3E1E" />
            <rect x="26" y="23" width="1" height="1" fill="#6B3E1E" />
            <rect x="25" y="24" width="1" height="1" fill="#6B3E1E" />
            <rect x="24" y="25" width="1" height="1" fill="#6B3E1E" />
          </g>
        </svg>
				</button>

				<button
					type="button"
					className="ny-prop ny-tree"
					id="ny-tree"
					data-lights={treeMode}
					aria-label="Новогодняя ёлка: нажми, чтобы переключить режим огоньков"
					title="Новогодняя ёлка · нажми, чтобы переключить огоньки"
					onClick={cycleTree}
				>
					<svg viewBox="0 0 48 62" className="ny-tree-svg" shapeRendering="crispEdges" aria-hidden="true">
          <g className="ny-shadow">
            <rect x="11" y="56" width="27" height="1" />
            <rect x="7" y="57" width="35" height="1" />
            <rect x="5" y="58" width="39" height="1" />
            <rect x="7" y="59" width="35" height="1" />
            <rect x="11" y="60" width="27" height="1" />
          </g>
          <g className="ny-star-glow">
            <rect x="24" y="1" width="1" height="1" fill="#FFD93B" />
            <rect x="21" y="2" width="7" height="1" fill="#FFD93B" />
            <rect x="21" y="3" width="7" height="1" fill="#FFD93B" />
            <rect x="21" y="4" width="7" height="1" fill="#FFD93B" />
            <rect x="20" y="5" width="9" height="1" fill="#FFD93B" />
            <rect x="21" y="6" width="7" height="1" fill="#FFD93B" />
            <rect x="21" y="7" width="7" height="1" fill="#FFD93B" />
            <rect x="21" y="8" width="7" height="1" fill="#FFD93B" />
            <rect x="24" y="9" width="1" height="1" fill="#FFD93B" />
          </g>
          <rect x="24" y="1" width="1" height="1" fill="#9E6200" />
          <rect x="23" y="3" width="1" height="1" fill="#9E6200" />
          <rect x="25" y="3" width="1" height="1" fill="#9E6200" />
          <rect x="21" y="4" width="1" height="1" fill="#9E6200" />
          <rect x="27" y="4" width="1" height="1" fill="#9E6200" />
          <rect x="22" y="5" width="1" height="1" fill="#9E6200" />
          <rect x="26" y="5" width="1" height="1" fill="#9E6200" />
          <rect x="22" y="7" width="1" height="1" fill="#9E6200" />
          <rect x="26" y="7" width="1" height="1" fill="#9E6200" />
          <rect x="22" y="8" width="1" height="1" fill="#9E6200" />
          <rect x="26" y="8" width="1" height="1" fill="#9E6200" />
          <rect x="24" y="2" width="1" height="1" fill="#FFD426" />
          <rect x="24" y="3" width="1" height="1" fill="#FFD426" />
          <rect x="22" y="4" width="2" height="1" fill="#FFD426" />
          <rect x="25" y="4" width="2" height="1" fill="#FFD426" />
          <rect x="23" y="5" width="3" height="1" fill="#FFD426" />
          <rect x="23" y="6" width="3" height="1" fill="#FFD426" />
          <rect x="23" y="7" width="1" height="1" fill="#FFD426" />
          <rect x="25" y="7" width="1" height="1" fill="#FFD426" />
          <rect x="18" y="16" width="1" height="1" fill="#FFD426" />
          <rect x="30" y="16" width="1" height="1" fill="#FFD426" />
          <rect x="20" y="17" width="1" height="1" fill="#FFD426" />
          <rect x="28" y="17" width="1" height="1" fill="#FFD426" />
          <rect x="22" y="18" width="1" height="1" fill="#FFD426" />
          <rect x="24" y="18" width="1" height="1" fill="#FFD426" />
          <rect x="26" y="18" width="1" height="1" fill="#FFD426" />
          <rect x="28" y="22" width="1" height="1" fill="#FFD426" />
          <rect x="27" y="23" width="2" height="1" fill="#FFD426" />
          <rect x="16" y="26" width="1" height="1" fill="#FFD426" />
          <rect x="32" y="26" width="1" height="1" fill="#FFD426" />
          <rect x="18" y="27" width="1" height="1" fill="#FFD426" />
          <rect x="30" y="27" width="1" height="1" fill="#FFD426" />
          <rect x="20" y="28" width="1" height="1" fill="#FFD426" />
          <rect x="22" y="28" width="1" height="1" fill="#FFD426" />
          <rect x="24" y="28" width="1" height="1" fill="#FFD426" />
          <rect x="26" y="28" width="1" height="1" fill="#FFD426" />
          <rect x="28" y="28" width="1" height="1" fill="#FFD426" />
          <rect x="17" y="35" width="1" height="1" fill="#FFD426" />
          <rect x="12" y="36" width="1" height="1" fill="#FFD426" />
          <rect x="16" y="36" width="2" height="1" fill="#FFD426" />
          <rect x="36" y="36" width="1" height="1" fill="#FFD426" />
          <rect x="14" y="37" width="1" height="1" fill="#FFD426" />
          <rect x="16" y="37" width="1" height="1" fill="#FFD426" />
          <rect x="32" y="37" width="1" height="1" fill="#FFD426" />
          <rect x="34" y="37" width="1" height="1" fill="#FFD426" />
          <rect x="18" y="38" width="1" height="1" fill="#FFD426" />
          <rect x="20" y="38" width="1" height="1" fill="#FFD426" />
          <rect x="22" y="38" width="1" height="1" fill="#FFD426" />
          <rect x="24" y="38" width="1" height="1" fill="#FFD426" />
          <rect x="26" y="38" width="1" height="1" fill="#FFD426" />
          <rect x="28" y="38" width="1" height="1" fill="#FFD426" />
          <rect x="30" y="38" width="1" height="1" fill="#FFD426" />
          <rect x="37" y="45" width="1" height="1" fill="#FFD426" />
          <rect x="8" y="46" width="1" height="1" fill="#FFD426" />
          <rect x="36" y="46" width="2" height="1" fill="#FFD426" />
          <rect x="40" y="46" width="1" height="1" fill="#FFD426" />
          <rect x="10" y="47" width="1" height="1" fill="#FFD426" />
          <rect x="12" y="47" width="1" height="1" fill="#FFD426" />
          <rect x="14" y="47" width="1" height="1" fill="#FFD426" />
          <rect x="34" y="47" width="1" height="1" fill="#FFD426" />
          <rect x="36" y="47" width="1" height="1" fill="#FFD426" />
          <rect x="38" y="47" width="1" height="1" fill="#FFD426" />
          <rect x="16" y="48" width="1" height="1" fill="#FFD426" />
          <rect x="18" y="48" width="1" height="1" fill="#FFD426" />
          <rect x="20" y="48" width="1" height="1" fill="#FFD426" />
          <rect x="22" y="48" width="1" height="1" fill="#FFD426" />
          <rect x="24" y="48" width="1" height="1" fill="#FFD426" />
          <rect x="26" y="48" width="1" height="1" fill="#FFD426" />
          <rect x="28" y="48" width="1" height="1" fill="#FFD426" />
          <rect x="30" y="48" width="1" height="1" fill="#FFD426" />
          <rect x="32" y="48" width="1" height="1" fill="#FFD426" />
          <rect x="9" y="50" width="1" height="1" fill="#FFD426" />
          <rect x="11" y="50" width="1" height="1" fill="#FFD426" />
          <rect x="10" y="51" width="1" height="1" fill="#FFD426" />
          <rect x="10" y="52" width="1" height="1" fill="#FFD426" />
          <rect x="10" y="53" width="1" height="1" fill="#FFD426" />
          <rect x="10" y="54" width="1" height="1" fill="#FFD426" />
          <rect x="7" y="55" width="7" height="1" fill="#FFD426" />
          <rect x="10" y="56" width="1" height="1" fill="#FFD426" />
          <rect x="10" y="57" width="1" height="1" fill="#FFD426" />
          <rect x="10" y="58" width="1" height="1" fill="#FFD426" />
          <rect x="24" y="4" width="1" height="1" fill="#FFF9CC" />
          <rect x="23" y="8" width="1" height="1" fill="#082E18" />
          <rect x="25" y="8" width="1" height="1" fill="#082E18" />
          <rect x="22" y="9" width="1" height="1" fill="#082E18" />
          <rect x="26" y="9" width="1" height="1" fill="#082E18" />
          <rect x="22" y="10" width="1" height="1" fill="#082E18" />
          <rect x="26" y="10" width="1" height="1" fill="#082E18" />
          <rect x="21" y="11" width="1" height="1" fill="#082E18" />
          <rect x="27" y="11" width="1" height="1" fill="#082E18" />
          <rect x="20" y="12" width="1" height="1" fill="#082E18" />
          <rect x="28" y="12" width="1" height="1" fill="#082E18" />
          <rect x="20" y="13" width="1" height="1" fill="#082E18" />
          <rect x="28" y="13" width="1" height="1" fill="#082E18" />
          <rect x="19" y="14" width="1" height="1" fill="#082E18" />
          <rect x="29" y="14" width="1" height="1" fill="#082E18" />
          <rect x="18" y="15" width="1" height="1" fill="#082E18" />
          <rect x="30" y="15" width="1" height="1" fill="#082E18" />
          <rect x="17" y="17" width="1" height="1" fill="#082E18" />
          <rect x="31" y="17" width="1" height="1" fill="#082E18" />
          <rect x="16" y="18" width="1" height="1" fill="#082E18" />
          <rect x="32" y="18" width="1" height="1" fill="#082E18" />
          <rect x="16" y="19" width="1" height="1" fill="#082E18" />
          <rect x="32" y="19" width="1" height="1" fill="#082E18" />
          <rect x="15" y="20" width="19" height="1" fill="#082E18" />
          <rect x="19" y="21" width="1" height="1" fill="#082E18" />
          <rect x="29" y="21" width="1" height="1" fill="#082E18" />
          <rect x="18" y="22" width="1" height="1" fill="#082E18" />
          <rect x="30" y="22" width="1" height="1" fill="#082E18" />
          <rect x="17" y="23" width="1" height="1" fill="#082E18" />
          <rect x="31" y="23" width="1" height="1" fill="#082E18" />
          <rect x="17" y="24" width="1" height="1" fill="#082E18" />
          <rect x="31" y="24" width="1" height="1" fill="#082E18" />
          <rect x="16" y="25" width="1" height="1" fill="#082E18" />
          <rect x="32" y="25" width="1" height="1" fill="#082E18" />
          <rect x="14" y="27" width="1" height="1" fill="#082E18" />
          <rect x="34" y="27" width="1" height="1" fill="#082E18" />
          <rect x="14" y="28" width="1" height="1" fill="#082E18" />
          <rect x="34" y="28" width="1" height="1" fill="#082E18" />
          <rect x="13" y="29" width="1" height="1" fill="#082E18" />
          <rect x="35" y="29" width="1" height="1" fill="#082E18" />
          <rect x="12" y="30" width="25" height="1" fill="#082E18" />
          <rect x="18" y="31" width="1" height="1" fill="#082E18" />
          <rect x="30" y="31" width="1" height="1" fill="#082E18" />
          <rect x="17" y="32" width="1" height="1" fill="#082E18" />
          <rect x="31" y="32" width="1" height="1" fill="#082E18" />
          <rect x="15" y="33" width="1" height="1" fill="#082E18" />
          <rect x="33" y="33" width="1" height="1" fill="#082E18" />
          <rect x="14" y="34" width="1" height="1" fill="#082E18" />
          <rect x="34" y="34" width="1" height="1" fill="#082E18" />
          <rect x="13" y="35" width="1" height="1" fill="#082E18" />
          <rect x="35" y="35" width="1" height="1" fill="#082E18" />
          <rect x="11" y="37" width="1" height="1" fill="#082E18" />
          <rect x="37" y="37" width="1" height="1" fill="#082E18" />
          <rect x="10" y="38" width="1" height="1" fill="#082E18" />
          <rect x="38" y="38" width="1" height="1" fill="#082E18" />
          <rect x="9" y="39" width="1" height="1" fill="#082E18" />
          <rect x="39" y="39" width="1" height="1" fill="#082E18" />
          <rect x="8" y="40" width="33" height="1" fill="#082E18" />
          <rect x="16" y="41" width="1" height="1" fill="#082E18" />
          <rect x="32" y="41" width="1" height="1" fill="#082E18" />
          <rect x="15" y="42" width="1" height="1" fill="#082E18" />
          <rect x="33" y="42" width="1" height="1" fill="#082E18" />
          <rect x="13" y="43" width="1" height="1" fill="#082E18" />
          <rect x="35" y="43" width="1" height="1" fill="#082E18" />
          <rect x="12" y="44" width="1" height="1" fill="#082E18" />
          <rect x="36" y="44" width="1" height="1" fill="#082E18" />
          <rect x="11" y="45" width="1" height="1" fill="#082E18" />
          <rect x="8" y="47" width="1" height="1" fill="#082E18" />
          <rect x="40" y="47" width="1" height="1" fill="#082E18" />
          <rect x="7" y="48" width="1" height="1" fill="#082E18" />
          <rect x="41" y="48" width="1" height="1" fill="#082E18" />
          <rect x="5" y="49" width="1" height="1" fill="#082E18" />
          <rect x="43" y="49" width="1" height="1" fill="#082E18" />
          <rect x="4" y="50" width="5" height="1" fill="#082E18" />
          <rect x="10" y="50" width="1" height="1" fill="#082E18" />
          <rect x="12" y="50" width="20" height="1" fill="#082E18" />
          <rect x="42" y="50" width="3" height="1" fill="#082E18" />
          <rect x="24" y="8" width="1" height="1" fill="#146936" />
          <rect x="23" y="9" width="3" height="1" fill="#146936" />
          <rect x="23" y="10" width="3" height="1" fill="#146936" />
          <rect x="23" y="11" width="4" height="1" fill="#146936" />
          <rect x="23" y="12" width="5" height="1" fill="#146936" />
          <rect x="23" y="13" width="5" height="1" fill="#146936" />
          <rect x="24" y="14" width="5" height="1" fill="#146936" />
          <rect x="24" y="15" width="6" height="1" fill="#146936" />
          <rect x="24" y="16" width="6" height="1" fill="#146936" />
          <rect x="24" y="17" width="4" height="1" fill="#146936" />
          <rect x="30" y="17" width="1" height="1" fill="#146936" />
          <rect x="28" y="18" width="4" height="1" fill="#146936" />
          <rect x="24" y="19" width="6" height="1" fill="#146936" />
          <rect x="24" y="21" width="5" height="1" fill="#146936" />
          <rect x="24" y="22" width="3" height="1" fill="#146936" />
          <rect x="29" y="22" width="1" height="1" fill="#146936" />
          <rect x="24" y="23" width="3" height="1" fill="#146936" />
          <rect x="29" y="23" width="2" height="1" fill="#146936" />
          <rect x="24" y="24" width="7" height="1" fill="#146936" />
          <rect x="24" y="25" width="8" height="1" fill="#146936" />
          <rect x="25" y="26" width="7" height="1" fill="#146936" />
          <rect x="25" y="27" width="4" height="1" fill="#146936" />
          <rect x="32" y="27" width="2" height="1" fill="#146936" />
          <rect x="29" y="28" width="5" height="1" fill="#146936" />
          <rect x="25" y="29" width="7" height="1" fill="#146936" />
          <rect x="26" y="31" width="4" height="1" fill="#146936" />
          <rect x="26" y="32" width="5" height="1" fill="#146936" />
          <rect x="25" y="33" width="8" height="1" fill="#146936" />
          <rect x="25" y="34" width="7" height="1" fill="#146936" />
          <rect x="25" y="35" width="7" height="1" fill="#146936" />
          <rect x="34" y="35" width="1" height="1" fill="#146936" />
          <rect x="25" y="36" width="11" height="1" fill="#146936" />
          <rect x="26" y="37" width="5" height="1" fill="#146936" />
          <rect x="36" y="37" width="1" height="1" fill="#146936" />
          <rect x="31" y="38" width="7" height="1" fill="#146936" />
          <rect x="26" y="39" width="9" height="1" fill="#146936" />
          <rect x="24" y="41" width="8" height="1" fill="#146936" />
          <rect x="25" y="42" width="8" height="1" fill="#146936" />
          <rect x="25" y="43" width="4" height="1" fill="#146936" />
          <rect x="31" y="43" width="4" height="1" fill="#146936" />
          <rect x="25" y="44" width="4" height="1" fill="#146936" />
          <rect x="31" y="44" width="5" height="1" fill="#146936" />
          <rect x="26" y="45" width="10" height="1" fill="#146936" />
          <rect x="26" y="46" width="10" height="1" fill="#146936" />
          <rect x="38" y="46" width="1" height="1" fill="#146936" />
          <rect x="26" y="47" width="7" height="1" fill="#146936" />
          <rect x="39" y="47" width="1" height="1" fill="#146936" />
          <rect x="33" y="48" width="8" height="1" fill="#146936" />
          <rect x="27" y="49" width="8" height="1" fill="#146936" />
          <rect x="36" y="49" width="2" height="1" fill="#146936" />
          <rect x="22" y="11" width="1" height="1" fill="#229452" />
          <rect x="21" y="12" width="2" height="1" fill="#229452" />
          <rect x="21" y="13" width="2" height="1" fill="#229452" />
          <rect x="20" y="14" width="4" height="1" fill="#229452" />
          <rect x="19" y="15" width="2" height="1" fill="#229452" />
          <rect x="23" y="15" width="1" height="1" fill="#229452" />
          <rect x="19" y="16" width="2" height="1" fill="#229452" />
          <rect x="23" y="16" width="1" height="1" fill="#229452" />
          <rect x="18" y="17" width="1" height="1" fill="#229452" />
          <rect x="21" y="17" width="3" height="1" fill="#229452" />
          <rect x="17" y="18" width="4" height="1" fill="#229452" />
          <rect x="19" y="19" width="5" height="1" fill="#229452" />
          <rect x="20" y="21" width="4" height="1" fill="#229452" />
          <rect x="19" y="22" width="5" height="1" fill="#229452" />
          <rect x="18" y="23" width="6" height="1" fill="#229452" />
          <rect x="18" y="24" width="6" height="1" fill="#229452" />
          <rect x="17" y="25" width="2" height="1" fill="#229452" />
          <rect x="21" y="25" width="3" height="1" fill="#229452" />
          <rect x="17" y="26" width="2" height="1" fill="#229452" />
          <rect x="21" y="26" width="4" height="1" fill="#229452" />
          <rect x="15" y="27" width="2" height="1" fill="#229452" />
          <rect x="20" y="27" width="5" height="1" fill="#229452" />
          <rect x="15" y="28" width="5" height="1" fill="#229452" />
          <rect x="17" y="29" width="8" height="1" fill="#229452" />
          <rect x="19" y="31" width="5" height="1" fill="#229452" />
          <rect x="18" y="32" width="6" height="1" fill="#229452" />
          <rect x="16" y="33" width="9" height="1" fill="#229452" />
          <rect x="15" y="34" width="10" height="1" fill="#229452" />
          <rect x="14" y="35" width="2" height="1" fill="#229452" />
          <rect x="18" y="35" width="7" height="1" fill="#229452" />
          <rect x="13" y="36" width="3" height="1" fill="#229452" />
          <rect x="18" y="36" width="7" height="1" fill="#229452" />
          <rect x="12" y="37" width="1" height="1" fill="#229452" />
          <rect x="18" y="37" width="8" height="1" fill="#229452" />
          <rect x="11" y="38" width="7" height="1" fill="#229452" />
          <rect x="14" y="39" width="12" height="1" fill="#229452" />
          <rect x="17" y="41" width="4" height="1" fill="#229452" />
          <rect x="23" y="41" width="1" height="1" fill="#229452" />
          <rect x="16" y="42" width="5" height="1" fill="#229452" />
          <rect x="23" y="42" width="2" height="1" fill="#229452" />
          <rect x="14" y="43" width="11" height="1" fill="#229452" />
          <rect x="13" y="44" width="12" height="1" fill="#229452" />
          <rect x="12" y="45" width="1" height="1" fill="#229452" />
          <rect x="15" y="45" width="11" height="1" fill="#229452" />
          <rect x="10" y="46" width="3" height="1" fill="#229452" />
          <rect x="15" y="46" width="11" height="1" fill="#229452" />
          <rect x="9" y="47" width="1" height="1" fill="#229452" />
          <rect x="16" y="47" width="10" height="1" fill="#229452" />
          <rect x="8" y="48" width="8" height="1" fill="#229452" />
          <rect x="11" y="49" width="16" height="1" fill="#229452" />
          <rect x="21" y="15" width="1" height="1" fill="#FFFFFF" />
          <rect x="27" y="22" width="1" height="1" fill="#FFFFFF" />
          <rect x="19" y="25" width="1" height="1" fill="#FFFFFF" />
          <rect x="24" y="31" width="1" height="1" fill="#FFFFFF" />
          <rect x="32" y="34" width="1" height="1" fill="#FFFFFF" />
          <rect x="16" y="35" width="1" height="1" fill="#FFFFFF" />
          <rect x="21" y="41" width="1" height="1" fill="#FFFFFF" />
          <rect x="29" y="43" width="1" height="1" fill="#FFFFFF" />
          <rect x="13" y="45" width="1" height="1" fill="#FFFFFF" />
          <rect x="36" y="45" width="1" height="1" fill="#FFFFFF" />
          <rect x="35" y="49" width="1" height="1" fill="#FFFFFF" />
          <rect x="38" y="49" width="1" height="1" fill="#FFFFFF" />
          <rect x="36" y="50" width="2" height="1" fill="#FFFFFF" />
          <rect x="36" y="51" width="2" height="1" fill="#FFFFFF" />
          <rect x="36" y="52" width="2" height="1" fill="#FFFFFF" />
          <rect x="36" y="53" width="2" height="1" fill="#FFFFFF" />
          <rect x="33" y="54" width="8" height="1" fill="#FFFFFF" />
          <rect x="33" y="55" width="8" height="1" fill="#FFFFFF" />
          <rect x="36" y="56" width="2" height="1" fill="#FFFFFF" />
          <rect x="36" y="57" width="2" height="1" fill="#FFFFFF" />
          <rect x="36" y="58" width="2" height="1" fill="#FFFFFF" />
          <rect x="22" y="15" width="1" height="1" fill="#E62E2E" />
          <rect x="21" y="16" width="2" height="1" fill="#E62E2E" />
          <rect x="33" y="34" width="1" height="1" fill="#E62E2E" />
          <rect x="32" y="35" width="2" height="1" fill="#E62E2E" />
          <rect x="14" y="45" width="1" height="1" fill="#E62E2E" />
          <rect x="13" y="46" width="2" height="1" fill="#E62E2E" />
          <rect x="6" y="51" width="4" height="1" fill="#E62E2E" />
          <rect x="11" y="51" width="4" height="1" fill="#E62E2E" />
          <rect x="6" y="52" width="4" height="1" fill="#E62E2E" />
          <rect x="11" y="52" width="4" height="1" fill="#E62E2E" />
          <rect x="7" y="53" width="3" height="1" fill="#E62E2E" />
          <rect x="11" y="53" width="3" height="1" fill="#E62E2E" />
          <rect x="18" y="53" width="1" height="1" fill="#E62E2E" />
          <rect x="21" y="53" width="1" height="1" fill="#E62E2E" />
          <rect x="7" y="54" width="3" height="1" fill="#E62E2E" />
          <rect x="11" y="54" width="3" height="1" fill="#E62E2E" />
          <rect x="19" y="54" width="2" height="1" fill="#E62E2E" />
          <rect x="19" y="55" width="2" height="1" fill="#E62E2E" />
          <rect x="7" y="56" width="3" height="1" fill="#E62E2E" />
          <rect x="11" y="56" width="3" height="1" fill="#E62E2E" />
          <rect x="19" y="56" width="2" height="1" fill="#E62E2E" />
          <rect x="7" y="57" width="3" height="1" fill="#E62E2E" />
          <rect x="11" y="57" width="3" height="1" fill="#E62E2E" />
          <rect x="17" y="57" width="6" height="1" fill="#E62E2E" />
          <rect x="19" y="58" width="2" height="1" fill="#E62E2E" />
          <rect x="19" y="59" width="2" height="1" fill="#E62E2E" />
          <rect x="19" y="17" width="1" height="1" fill="#E6B82E" />
          <rect x="29" y="17" width="1" height="1" fill="#E6B82E" />
          <rect x="21" y="18" width="1" height="1" fill="#E6B82E" />
          <rect x="23" y="18" width="1" height="1" fill="#E6B82E" />
          <rect x="25" y="18" width="1" height="1" fill="#E6B82E" />
          <rect x="27" y="18" width="1" height="1" fill="#E6B82E" />
          <rect x="15" y="26" width="1" height="1" fill="#E6B82E" />
          <rect x="33" y="26" width="1" height="1" fill="#E6B82E" />
          <rect x="17" y="27" width="1" height="1" fill="#E6B82E" />
          <rect x="19" y="27" width="1" height="1" fill="#E6B82E" />
          <rect x="29" y="27" width="1" height="1" fill="#E6B82E" />
          <rect x="31" y="27" width="1" height="1" fill="#E6B82E" />
          <rect x="21" y="28" width="1" height="1" fill="#E6B82E" />
          <rect x="23" y="28" width="1" height="1" fill="#E6B82E" />
          <rect x="25" y="28" width="1" height="1" fill="#E6B82E" />
          <rect x="27" y="28" width="1" height="1" fill="#E6B82E" />
          <rect x="11" y="36" width="1" height="1" fill="#E6B82E" />
          <rect x="37" y="36" width="1" height="1" fill="#E6B82E" />
          <rect x="13" y="37" width="1" height="1" fill="#E6B82E" />
          <rect x="15" y="37" width="1" height="1" fill="#E6B82E" />
          <rect x="17" y="37" width="1" height="1" fill="#E6B82E" />
          <rect x="31" y="37" width="1" height="1" fill="#E6B82E" />
          <rect x="33" y="37" width="1" height="1" fill="#E6B82E" />
          <rect x="35" y="37" width="1" height="1" fill="#E6B82E" />
          <rect x="19" y="38" width="1" height="1" fill="#E6B82E" />
          <rect x="21" y="38" width="1" height="1" fill="#E6B82E" />
          <rect x="23" y="38" width="1" height="1" fill="#E6B82E" />
          <rect x="25" y="38" width="1" height="1" fill="#E6B82E" />
          <rect x="27" y="38" width="1" height="1" fill="#E6B82E" />
          <rect x="29" y="38" width="1" height="1" fill="#E6B82E" />
          <rect x="7" y="46" width="1" height="1" fill="#E6B82E" />
          <rect x="9" y="46" width="1" height="1" fill="#E6B82E" />
          <rect x="39" y="46" width="1" height="1" fill="#E6B82E" />
          <rect x="41" y="46" width="1" height="1" fill="#E6B82E" />
          <rect x="11" y="47" width="1" height="1" fill="#E6B82E" />
          <rect x="13" y="47" width="1" height="1" fill="#E6B82E" />
          <rect x="15" y="47" width="1" height="1" fill="#E6B82E" />
          <rect x="33" y="47" width="1" height="1" fill="#E6B82E" />
          <rect x="35" y="47" width="1" height="1" fill="#E6B82E" />
          <rect x="37" y="47" width="1" height="1" fill="#E6B82E" />
          <rect x="17" y="48" width="1" height="1" fill="#E6B82E" />
          <rect x="19" y="48" width="1" height="1" fill="#E6B82E" />
          <rect x="21" y="48" width="1" height="1" fill="#E6B82E" />
          <rect x="23" y="48" width="1" height="1" fill="#E6B82E" />
          <rect x="25" y="48" width="1" height="1" fill="#E6B82E" />
          <rect x="27" y="48" width="1" height="1" fill="#E6B82E" />
          <rect x="29" y="48" width="1" height="1" fill="#E6B82E" />
          <rect x="31" y="48" width="1" height="1" fill="#E6B82E" />
          <rect x="17" y="19" width="2" height="1" fill="#EBF7FF" />
          <rect x="30" y="19" width="2" height="1" fill="#EBF7FF" />
          <rect x="14" y="29" width="3" height="1" fill="#EBF7FF" />
          <rect x="32" y="29" width="3" height="1" fill="#EBF7FF" />
          <rect x="10" y="39" width="4" height="1" fill="#EBF7FF" />
          <rect x="35" y="39" width="4" height="1" fill="#EBF7FF" />
          <rect x="6" y="49" width="5" height="1" fill="#EBF7FF" />
          <rect x="39" y="49" width="4" height="1" fill="#EBF7FF" />
          <rect x="20" y="25" width="1" height="1" fill="#2DA6FF" />
          <rect x="19" y="26" width="2" height="1" fill="#2DA6FF" />
          <rect x="22" y="41" width="1" height="1" fill="#2DA6FF" />
          <rect x="21" y="42" width="2" height="1" fill="#2DA6FF" />
          <rect x="25" y="31" width="1" height="1" fill="#FF5CA8" />
          <rect x="24" y="32" width="2" height="1" fill="#FF5CA8" />
          <rect x="30" y="43" width="1" height="1" fill="#FF5CA8" />
          <rect x="29" y="44" width="2" height="1" fill="#FF5CA8" />
          <rect x="32" y="50" width="4" height="1" fill="#14181F" />
          <rect x="38" y="50" width="4" height="1" fill="#14181F" />
          <rect x="32" y="51" width="1" height="1" fill="#14181F" />
          <rect x="41" y="51" width="1" height="1" fill="#14181F" />
          <rect x="32" y="52" width="1" height="1" fill="#14181F" />
          <rect x="41" y="52" width="1" height="1" fill="#14181F" />
          <rect x="6" y="53" width="1" height="1" fill="#14181F" />
          <rect x="14" y="53" width="1" height="1" fill="#14181F" />
          <rect x="32" y="53" width="1" height="1" fill="#14181F" />
          <rect x="41" y="53" width="1" height="1" fill="#14181F" />
          <rect x="6" y="54" width="1" height="1" fill="#14181F" />
          <rect x="14" y="54" width="1" height="1" fill="#14181F" />
          <rect x="16" y="54" width="3" height="1" fill="#14181F" />
          <rect x="21" y="54" width="3" height="1" fill="#14181F" />
          <rect x="32" y="54" width="1" height="1" fill="#14181F" />
          <rect x="41" y="54" width="1" height="1" fill="#14181F" />
          <rect x="6" y="55" width="1" height="1" fill="#14181F" />
          <rect x="14" y="55" width="1" height="1" fill="#14181F" />
          <rect x="16" y="55" width="1" height="1" fill="#14181F" />
          <rect x="23" y="55" width="1" height="1" fill="#14181F" />
          <rect x="32" y="55" width="1" height="1" fill="#14181F" />
          <rect x="41" y="55" width="1" height="1" fill="#14181F" />
          <rect x="6" y="56" width="1" height="1" fill="#14181F" />
          <rect x="14" y="56" width="1" height="1" fill="#14181F" />
          <rect x="16" y="56" width="1" height="1" fill="#14181F" />
          <rect x="23" y="56" width="1" height="1" fill="#14181F" />
          <rect x="32" y="56" width="1" height="1" fill="#14181F" />
          <rect x="41" y="56" width="1" height="1" fill="#14181F" />
          <rect x="6" y="57" width="1" height="1" fill="#14181F" />
          <rect x="14" y="57" width="1" height="1" fill="#14181F" />
          <rect x="16" y="57" width="1" height="1" fill="#14181F" />
          <rect x="23" y="57" width="1" height="1" fill="#14181F" />
          <rect x="32" y="57" width="1" height="1" fill="#14181F" />
          <rect x="41" y="57" width="1" height="1" fill="#14181F" />
          <rect x="6" y="58" width="4" height="1" fill="#14181F" />
          <rect x="11" y="58" width="4" height="1" fill="#14181F" />
          <rect x="16" y="58" width="1" height="1" fill="#14181F" />
          <rect x="23" y="58" width="1" height="1" fill="#14181F" />
          <rect x="32" y="58" width="4" height="1" fill="#14181F" />
          <rect x="38" y="58" width="4" height="1" fill="#14181F" />
          <rect x="16" y="59" width="3" height="1" fill="#14181F" />
          <rect x="21" y="59" width="3" height="1" fill="#14181F" />
          <rect x="20" y="51" width="1" height="1" fill="#2B1406" />
          <rect x="27" y="51" width="1" height="1" fill="#2B1406" />
          <rect x="20" y="52" width="1" height="1" fill="#2B1406" />
          <rect x="27" y="52" width="1" height="1" fill="#2B1406" />
          <rect x="20" y="53" width="1" height="1" fill="#2B1406" />
          <rect x="27" y="53" width="1" height="1" fill="#2B1406" />
          <rect x="27" y="54" width="1" height="1" fill="#2B1406" />
          <rect x="27" y="55" width="1" height="1" fill="#2B1406" />
          <rect x="27" y="56" width="1" height="1" fill="#2B1406" />
          <rect x="27" y="57" width="1" height="1" fill="#2B1406" />
          <rect x="24" y="58" width="4" height="1" fill="#2B1406" />
          <rect x="21" y="51" width="1" height="1" fill="#6E3B18" />
          <rect x="24" y="51" width="3" height="1" fill="#6E3B18" />
          <rect x="21" y="52" width="1" height="1" fill="#6E3B18" />
          <rect x="24" y="52" width="3" height="1" fill="#6E3B18" />
          <rect x="24" y="53" width="3" height="1" fill="#6E3B18" />
          <rect x="24" y="54" width="3" height="1" fill="#6E3B18" />
          <rect x="24" y="55" width="3" height="1" fill="#6E3B18" />
          <rect x="24" y="56" width="3" height="1" fill="#6E3B18" />
          <rect x="24" y="57" width="3" height="1" fill="#6E3B18" />
          <rect x="22" y="51" width="2" height="1" fill="#8C5027" />
          <rect x="22" y="52" width="2" height="1" fill="#8C5027" />
          <rect x="22" y="53" width="2" height="1" fill="#8C5027" />
          <rect x="33" y="51" width="3" height="1" fill="#1F5CA8" />
          <rect x="38" y="51" width="3" height="1" fill="#1F5CA8" />
          <rect x="33" y="52" width="3" height="1" fill="#1F5CA8" />
          <rect x="38" y="52" width="3" height="1" fill="#1F5CA8" />
          <rect x="33" y="53" width="3" height="1" fill="#1F5CA8" />
          <rect x="38" y="53" width="3" height="1" fill="#1F5CA8" />
          <rect x="33" y="56" width="3" height="1" fill="#1F5CA8" />
          <rect x="38" y="56" width="3" height="1" fill="#1F5CA8" />
          <rect x="33" y="57" width="3" height="1" fill="#1F5CA8" />
          <rect x="38" y="57" width="3" height="1" fill="#1F5CA8" />
          <rect x="17" y="55" width="2" height="1" fill="#1E8E45" />
          <rect x="21" y="55" width="2" height="1" fill="#1E8E45" />
          <rect x="17" y="56" width="2" height="1" fill="#1E8E45" />
          <rect x="21" y="56" width="2" height="1" fill="#1E8E45" />
          <rect x="17" y="58" width="2" height="1" fill="#1E8E45" />
          <rect x="21" y="58" width="2" height="1" fill="#1E8E45" />
          <g className="ny-bulb ny-bulb-a">
            <rect x="24" y="12" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="24" y="13" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="24" y="14" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="28" y="26" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="28" y="27" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="28" y="28" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="17" y="38" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="17" y="39" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="17" y="40" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="33" y="47" width="3" height="1" fill="#32E66B" className="ny-bulb-halo" />
            <rect x="33" y="48" width="3" height="1" fill="#32E66B" className="ny-bulb-halo" />
            <rect x="33" y="49" width="3" height="1" fill="#32E66B" className="ny-bulb-halo" />
            <rect x="25" y="13" width="1" height="1" fill="#FFF29C" />
            <rect x="29" y="27" width="1" height="1" fill="#C7F3FF" />
            <rect x="18" y="39" width="1" height="1" fill="#FFC4C0" />
            <rect x="34" y="48" width="1" height="1" fill="#C7FFD9" />
          </g>
          <g className="ny-bulb ny-bulb-b">
            <rect x="21" y="19" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="21" y="20" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="21" y="21" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="18" y="30" width="3" height="1" fill="#32E66B" className="ny-bulb-halo" />
            <rect x="18" y="31" width="3" height="1" fill="#32E66B" className="ny-bulb-halo" />
            <rect x="18" y="32" width="3" height="1" fill="#32E66B" className="ny-bulb-halo" />
            <rect x="26" y="37" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="26" y="38" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="26" y="39" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="14" y="47" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="14" y="48" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="14" y="49" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="22" y="20" width="1" height="1" fill="#C7F3FF" />
            <rect x="19" y="31" width="1" height="1" fill="#C7FFD9" />
            <rect x="27" y="38" width="1" height="1" fill="#FFF29C" />
            <rect x="15" y="48" width="1" height="1" fill="#FFD1E8" />
          </g>
          <g className="ny-bulb ny-bulb-c">
            <rect x="26" y="16" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="26" y="17" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="26" y="18" width="3" height="1" fill="#FF5CA8" className="ny-bulb-halo" />
            <rect x="22" y="25" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="22" y="26" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="22" y="27" width="3" height="1" fill="#FF3B30" className="ny-bulb-halo" />
            <rect x="33" y="37" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="33" y="38" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="33" y="39" width="3" height="1" fill="#38D6FF" className="ny-bulb-halo" />
            <rect x="24" y="46" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="24" y="47" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="24" y="48" width="3" height="1" fill="#FFD426" className="ny-bulb-halo" />
            <rect x="27" y="17" width="1" height="1" fill="#FFD1E8" />
            <rect x="23" y="26" width="1" height="1" fill="#FFC4C0" />
            <rect x="34" y="38" width="1" height="1" fill="#C7F3FF" />
            <rect x="25" y="47" width="1" height="1" fill="#FFF29C" />
          </g>
        </svg>
				</button>
			</div>
			<canvas ref={canvasRef} className="snow-canvas" id="snow-canvas" aria-hidden="true" />
		</>
	);
}
